import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, googleProvider };

/** Default 5-slot Gmail whitelist. Mirror these exact emails in firestore.rules! */
export const DEFAULT_ADMIN_EMAILS: string[] = (
  import.meta.env.VITE_ADMIN_EMAILS ||
  'subhajitmandal497@gmail.com,vyshual.service@gmail.com,kreativarijit@gmail.com,seetangshunaha77@gmail.com,contact.saptarshinaskar@gmail.com'
)
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean)
  .slice(0, 5);

export function isAuthorizedAdminEmail(
  email: string | null | undefined,
  allowedList?: string[]
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const list = (allowedList && allowedList.length > 0 ? allowedList : DEFAULT_ADMIN_EMAILS)
    .map((e) => e.trim().toLowerCase())
    .slice(0, 5);
  return list.includes(normalized);
}
