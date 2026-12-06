import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';


const app=initializeApp({
  apiKey: "AIzaSyCLy01skeeyCIqDFLkJUOs56o3cf6GFtoQ",
  authDomain: "superchat-3378a.firebaseapp.com",
  projectId: "superchat-3378a",
  storageBucket: "superchat-3378a.firebasestorage.app",
  messagingSenderId: "645193064024",
  appId: "1:645193064024:web:63becda7e227f89b66342d",
  measurementId: "G-DQL7K7MQRP"
})

export const auth = getAuth(app);
export const firestore = getFirestore(app);
export const provider = new GoogleAuthProvider();
