import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/**
 * מנקה רווחים, מירכאות (" / ') ופסיקים מיותרים במידה והערכים הועתקו ישירות מאובייקט JS של Firebase.
 */
function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .replace(/,+$/, '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

const rawProjectId = cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID);

const firebaseConfig = {
  apiKey: cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  // אם בטעות הודבק authDomain במקום projectId, מסירים את הסיומת .firebaseapp.com
  projectId: rawProjectId.replace(/\.firebaseapp\.com$/i, ''),
  storageBucket: cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnvValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.includes('your_api_key')
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
