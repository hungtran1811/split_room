import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FB_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FB_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
};

const hasFirebaseConfig = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId,
);

if (!hasFirebaseConfig && typeof console !== "undefined") {
  console.error(
    "[splitroom] Thiếu VITE_FB_API_KEY / VITE_FB_PROJECT_ID. Sao chép .env.example thành .env.local và điền cấu hình Firebase.",
  );
}

export const fbApp: FirebaseApp | null = hasFirebaseConfig
  ? initializeApp(firebaseConfig)
  : null;
export const auth: Auth | null = fbApp ? getAuth(fbApp) : null;

function createFirestore(app: FirebaseApp): Firestore {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return getFirestore(app);
  }
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (error) {
    console.warn("[splitroom] Firestore persistence not supported", error);
    return getFirestore(app);
  }
}

export const db: Firestore | null = fbApp ? createFirestore(fbApp) : null;
export const firebaseConfigured = hasFirebaseConfig;
