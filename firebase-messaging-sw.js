// Ye dono listeners Firebase se PEHLE hone chahiye
self.addEventListener('push', e => {
  const ack = e.data?.json()?.data?.ack; // phone tak pohanch gaya: double tick
  if (ack) e.waitUntil(fetch(ack, {method: 'POST', mode: 'no-cors'}).catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.stopImmediatePropagation();
  e.notification.close();
  const app = new URL('./', self.location).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const open = list.find(c => c.url.startsWith(app));
    return open ? open.focus() : clients.openWindow(app);
  }));
});
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyAfU8qrruiAISfewYn908Glmzc-Ls5UEg0',
  projectId: 'nexora-881cb',
  messagingSenderId: '184648162398',
  appId: '1:184648162398:web:d334344cadb5bbda2768cf'
});
firebase.messaging(); // band app par notification khud dikhata hai
