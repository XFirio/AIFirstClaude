import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getFunctions, Functions, httpsCallable } from 'firebase/functions';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

const firebaseConfig = {
  apiKey: extra['firebaseApiKey'] as string,
  authDomain: extra['firebaseAuthDomain'] as string,
  projectId: extra['firebaseProjectId'] as string,
  storageBucket: extra['firebaseStorageBucket'] as string,
  messagingSenderId: extra['firebaseMessagingSenderId'] as string,
  appId: extra['firebaseAppId'] as string,
};

const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);
export const functions: Functions = getFunctions(app, 'us-central1');

// Use emulators in development
if (__DEV__) {
  // Uncomment to connect to local emulators:
  // connectAuthEmulator(auth, 'http://localhost:9099');
  // connectFirestoreEmulator(db, 'localhost', 8080);
  // connectFunctionsEmulator(functions, 'localhost', 5001);
  // connectStorageEmulator(storage, 'localhost', 9199);
}

// ─── Callable Functions ───────────────────────────────────────────────────────
export const api = {
  getCatalogs: () => httpsCallable(functions, 'getCatalogs'),
  getAvailability: () => httpsCallable(functions, 'getAvailability'),
  createReservation: () => httpsCallable(functions, 'createReservation'),
  cancelReservation: () => httpsCallable(functions, 'cancelReservation'),
  updateReservationStatus: () => httpsCallable(functions, 'updateReservationStatus'),
  createPaymentIntent: () => httpsCallable(functions, 'createPaymentIntent'),
  confirmCashPayment: () => httpsCallable(functions, 'confirmCashPayment'),
};
