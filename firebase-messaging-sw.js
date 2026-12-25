importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyAfU8qrruiAISfewYn908Glmzc-Ls5UEg0',
  projectId: 'nexora-881cb',
  messagingSenderId: '184648162398',
  appId: '1:184648162398:web:d334344cadb5bbda2768cf'
});
firebase.messaging(); // band app par notification khud dikhata hai
