import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "routinely-7tybd",
  appId: "1:528163500152:web:940e51015a11586c927d8d",
  storageBucket: "routinely-7tybd.firebasestorage.app",
  apiKey: "AIzaSyAJCUJ49LQHLsd4qWq9xmAPSehMaky94Z4",
  authDomain: "routinely-7tybd.firebaseapp.com",
  measurementId: "",
  messagingSenderId: "528163500152"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
