// Shared Firebase Web SDK Configuration for Jyothi Infotech
// Paste your Firebase Console Web App config below (Project Settings -> General -> Your apps)
// Both public/index.html (Customer Mobile OTP) and public/admin.html (Admin Email/Password) use this file.

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAuxG8FsMcTX_htXjZK_buOUlAKtlyw1zU",
  authDomain: "jyothi-infotech.firebaseapp.com",
  projectId: "jyothi-infotech",
  storageBucket: "jyothi-infotech.firebasestorage.app",
  messagingSenderId: "65598586436",
  appId: "1:65598586436:web:7b495b25b86b0b2fea8611"
};

export function isFirebaseConfigured() {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.startsWith("PASTE_") &&
    FIREBASE_CONFIG.projectId &&
    !FIREBASE_CONFIG.projectId.startsWith("PASTE_")
  );
}
