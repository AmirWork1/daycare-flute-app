import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { auth } from './config';

/**
 * הגדרת שיטת ההתחברות ברירת המחדל עם Google:
 * - false (ברירת מחדל): שימוש ב-signInWithPopup (חלון קופץ מהיר ונוח ברוב הדפדפנים).
 * - true: שימוש ב-signInWithRedirect (מומלץ אם בדפדפנים מסוימים במובייל או ב-PWA חלונות קופצים נחסמים).
 */
export const USE_REDIRECT_AUTH = false;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) {
    throw new Error('Firebase Auth אינו מוגדר. יש לבדוק את קובץ ה-.env');
  }

  if (USE_REDIRECT_AUTH) {
    await signInWithRedirect(auth, googleProvider);
    return null;
  }

  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

/**
 * התחברות ישירה באמצעות הפניה (Redirect) – פתרון חלופי לדפדפנים שחוסמים Popup.
 */
export async function signInWithGoogleRedirect(): Promise<void> {
  if (!auth) {
    throw new Error('Firebase Auth אינו מוגדר. יש לבדוק את קובץ ה-.env');
  }
  await signInWithRedirect(auth, googleProvider);
}

/**
 * קליטת תוצאת התחברות במידה והופעל מצב signInWithRedirect.
 */
export async function checkAuthRedirectResult(): Promise<User | null> {
  if (!auth) return null;
  const result = await getRedirectResult(auth);
  return result ? result.user : null;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
