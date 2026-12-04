// Optional Firebase Adapter for Jyothi Infotech (Cloudflare Pages + Firebase Firestore/Auth)
// Use this ONLY if you want to store products/orders or handle login in Firebase instead of Cloudflare D1.
// Import via ES Modules in public/index.html after pasting your Firebase project credentials below.

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export async function fetchFirebaseProducts() {
  const snap = await getDocs(collection(db, "products"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createFirebaseOrder(orderPayload) {
  const ref = await addDoc(collection(db, "orders"), {
    ...orderPayload,
    status: "Processing",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function registerWithFirebase(email, password) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function loginWithFirebase(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}
