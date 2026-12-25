const {onValueCreated} = require('firebase-functions/v2/database');
const {initializeApp} = require('firebase-admin/app');
const {getDatabase} = require('firebase-admin/database');
const {getMessaging} = require('firebase-admin/messaging');
const {onRequest} = require('firebase-functions/v2/https');
initializeApp();
const ACK_URL = 'https://us-central1-nexora-881cb.cloudfunctions.net/ack';

async function push(uid, from, body, tag, ttl, data = {}) {
  const db = getDatabase();
  const [tokens, blocked] = await Promise.all([db.ref(`fcmTokens/${uid}`).get(), db.ref(`blocks/${uid}/${from}`).get()]);
  if (blocked.val() || !tokens.exists()) return;
  const entries = Object.entries(tokens.val());
  const res = await getMessaging().sendEachForMulticast({
    tokens: entries.map(e => e[1]),
    data,
    webpush: {headers: {Urgency: 'high', TTL: String(ttl)}, notification: {title: 'NEXORA', body, tag, renotify: true}}
  });
  await Promise.all(res.responses.map((r, i) =>
    r.error?.code === 'messaging/registration-token-not-registered' ? db.ref(`fcmTokens/${uid}/${entries[i][0]}`).remove() : null));
}

exports.onMessage = onValueCreated('/chats/{chat}/messages/{id}', async event => {
  const m = event.data.val(), ids = event.params.chat.split('_');
  // reaction, pin, vote, edit, delete par "New message" nahi
  if (!ids.includes(m.from) || m.target || m.edited || m.deleted) return;
  const to = ids.find(x => x !== m.from);
  if (!to) return;
  const ref = getDatabase().ref('acks').push();
  await ref.set({chat: event.params.chat, uid: to, ts: m.ts || Date.now()});
  // 7 din tak: phone offline ho to internet aate hi notification milegi
  await push(to, m.from, 'New message', event.params.chat, 604800, {ack: `${ACK_URL}?id=${ref.key}`});
});

exports.ack = onRequest({invoker: 'public'}, async (req, res) => {
  const id = String(req.query.id || '');
  if (req.method === 'POST' && /^[-\w]{20}$/.test(id)) {
    const db = getDatabase(), ref = db.ref(`acks/${id}`), a = (await ref.get()).val();
    if (a) {
      await db.ref(`chats/${a.chat}/delivered/${a.uid}`).transaction(v => Math.max(v || 0, a.ts));
      await ref.remove();
    }
  }
  res.status(204).end();
});

exports.onCall = onValueCreated('/calls/{uid}', event => {
  const c = event.data.val();
  return c.from ? push(event.params.uid, c.from, c.video ? 'Incoming video call' : 'Incoming audio call', 'call', 60) : null;
});
