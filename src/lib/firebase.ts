import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, doc, getDocFromServer } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

export interface FirebaseConnectionStatus {
  configured: boolean;
  initialized: boolean;
  firestoreReachable: boolean;
  securityRulesActive: boolean;
  projectId: string | null;
  message: string;
  error?: string;
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAEfmZuGDxnAObFowa6EyW5oJ1sdW_63sw',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'skc-daybook.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'skc-daybook',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'skc-daybook.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '179059784687',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:179059784687:web:fb48da6a1d4bb1d156541a',
};

const REQUIRED_ENV_VARS: Array<keyof typeof firebaseConfig> = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
];

const missingKeys = REQUIRED_ENV_VARS.filter(
  (key) => !firebaseConfig[key] || String(firebaseConfig[key]).trim() === ''
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let firebaseInitError: Error | null = null;

if (missingKeys.length > 0) {
  firebaseInitError = new Error(
    `Firebase configuration incomplete. Missing Vite env values for: ${missingKeys.join(', ')}. Check .env.local.`
  );
  if (import.meta.env.DEV) {
    console.warn(`[Firebase] ${firebaseInitError.message}`);
  }
} else {
  try {
    // Prevent duplicate Firebase initialization across HMR / module reloads
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (err) {
    firebaseInitError =
      err instanceof Error ? err : new Error('Unknown error initializing Firebase SDK');
    console.error('[Firebase] Initialization failed:', firebaseInitError);
  }
}

export const isFirebaseConfigured = (): boolean =>
  missingKeys.length === 0 && firebaseInitError === null && app !== null;

/**
 * Verifies Firebase SDK initialization and Firestore backend reachability
 * without requiring permissive/public database rules.
 *
 * A `permission-denied` response from Firestore confirms that:
 *  1) The client reached the configured Firestore project.
 *  2) Production-mode security rules are actively protecting the database.
 */
export const verifyFirebaseConnection = async (): Promise<FirebaseConnectionStatus> => {
  if (!isFirebaseConfigured() || !db || !app) {
    return {
      configured: missingKeys.length === 0,
      initialized: false,
      firestoreReachable: false,
      securityRulesActive: false,
      projectId: firebaseConfig.projectId || null,
      message:
        firebaseInitError?.message ||
        'Firebase is not initialized. Verify your .env.local configuration.',
      error: firebaseInitError?.message,
    };
  }

  try {
    const probeRef = doc(db, '_connection_probe', 'health_check');
    await getDocFromServer(probeRef);

    return {
      configured: true,
      initialized: true,
      firestoreReachable: true,
      securityRulesActive: false,
      projectId: app.options.projectId || null,
      message: `Connected to Firebase project "${app.options.projectId}".`,
    };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const message = err instanceof Error ? err.message : String(err);

    // Production security rules reject unauthenticated reads with permission-denied,
    // which confirms live connectivity to the project without public DB access.
    if (code === 'permission-denied') {
      return {
        configured: true,
        initialized: true,
        firestoreReachable: true,
        securityRulesActive: true,
        projectId: app.options.projectId || null,
        message: `Connected securely to Firebase project "${app.options.projectId}" (Production security rules active).`,
      };
    }

    return {
      configured: true,
      initialized: true,
      firestoreReachable: false,
      securityRulesActive: false,
      projectId: app.options.projectId || null,
      message: `Firebase initialized, but Firestore could not be reached (${code || 'error'}). Ensure Firestore is created in Firebase Console.`,
      error: message,
    };
  }
};

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return value;
}

export { app, db, auth, firebaseInitError };
