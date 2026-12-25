const {onValueCreated} = require('firebase-functions/v2/database');
const {initializeApp} = require('firebase-admin/app');
const {getDatabase} = require('firebase-admin/database');
const {getMessaging} = require('firebase-admin/messaging');
initializeApp();

async function push(uid, from, body, tag) {
  const db = getDatabase();
  const [tokens, blocked] = await Promise.all([db.ref(`fcmTokens/${uid}`).get(), db.ref(`blocks/${uid}/${from}`).get()]);
  if (blocked.val() || !tokens.exists()) return;
  const entries = Object.entries(tokens.val());
  const res = await getMessaging().sendEachForMulticast({
    tokens: entries.map(e => e[1]),
    webpush: {headers: {Urgency: 'high', TTL: '3600'}, notification: {title: 'NEXORA', body, tag, renotify: true}}
  });
  await Promise.all(res.responses.map((r, i) =>
    r.error?.code === 'messaging/registration-token-not-registered' ? db.ref(`fcmTokens/${uid}/${entries[i][0]}`).remove() : null));
}

exports.onMessage = onValueCreated('/chats/{chat}/messages/{id}', event => {
  const m = event.data.val(), ids = event.params.chat.split('_');
  if (!ids.includes(m.from)) return null;
  const to = ids.find(x => x !== m.from);
  return to ? push(to, m.from, 'New message', event.params.chat) : null;
});

exports.onCall = onValueCreated('/calls/{uid}', event => {
  const c = event.data.val();
  return c.from ? push(event.params.uid, c.from, c.video ? 'Incoming video call' : 'Incoming audio call', 'call') : null;
});
