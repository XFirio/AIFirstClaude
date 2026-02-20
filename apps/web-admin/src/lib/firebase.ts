import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getFunctions, Functions, httpsCallable } from 'firebase/functions';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app: FirebaseApp = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApps()[0];

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const functions: Functions = getFunctions(app, 'us-central1');

// Admin callable functions
export const adminApi = {
  assignWasher: () => httpsCallable(functions, 'assignWasher'),
  setUserRole: () => httpsCallable(functions, 'setUserRole'),
  optimizeRoute: () => httpsCallable(functions, 'optimizeRoute'),
  editRoutePlanOrder: () => httpsCallable(functions, 'editRoutePlanOrder'),
  upsertPricing: () => httpsCallable(functions, 'upsertPricing'),
  upsertDuration: () => httpsCallable(functions, 'upsertDuration'),
  updateAppConfig: () => httpsCallable(functions, 'updateAppConfig'),
  upsertVehicleMake: () => httpsCallable(functions, 'upsertVehicleMake'),
  upsertVehicleModel: () => httpsCallable(functions, 'upsertVehicleModel'),
  upsertTimeWindow: () => httpsCallable(functions, 'upsertTimeWindow'),
};
