import { create } from 'zustand';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export type UserRole = 'customer' | 'washer' | 'dispatcher' | 'super_admin';

export interface AppUser {
  uid: string;
  email: string | null;
  name: string;
  phone: string;
  role: UserRole;
}

interface AuthState {
  user: AppUser | null;
  firebaseUser: User | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  _init: () => () => void;
}

export interface SignUpParams {
  email: string;
  password: string;
  name: string;
  phone: string;
  acceptedPrivacy: boolean;
}

async function loadUserProfile(uid: string): Promise<AppUser | null> {
  const userDoc = await getDoc(doc(db, 'users', uid));
  if (!userDoc.exists()) return null;
  const data = userDoc.data();
  return {
    uid,
    email: data['email'] ?? null,
    name: data['name'] ?? '',
    phone: data['phone'] ?? '',
    role: data['role'] ?? 'customer',
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  firebaseUser: null,
  loading: false,
  error: null,
  initialized: false,

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const profile = await loadUserProfile(credential.user.uid);
      set({ firebaseUser: credential.user, user: profile, loading: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar sesión';
      set({ error: mapFirebaseError(msg), loading: false });
      throw err;
    }
  },

  signUp: async ({ email, password, name, phone, acceptedPrivacy }) => {
    if (!acceptedPrivacy) throw new Error('Debes aceptar el Aviso de Privacidad');
    set({ loading: true, error: null });
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      // Firestore doc is created by onUserCreated Cloud Function
      set({ firebaseUser: credential.user, loading: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrarse';
      set({ error: mapFirebaseError(msg), loading: false });
      throw err;
    }
  },

  signOut: async () => {
    await firebaseSignOut(auth);
    set({ user: null, firebaseUser: null });
  },

  clearError: () => set({ error: null }),

  _init: () => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await loadUserProfile(firebaseUser.uid);
        set({ firebaseUser, user: profile, initialized: true });
      } else {
        set({ firebaseUser: null, user: null, initialized: true });
      }
    });
    return unsub;
  },
}));

function mapFirebaseError(msg: string): string {
  if (msg.includes('user-not-found') || msg.includes('wrong-password')) {
    return 'Correo o contraseña incorrectos';
  }
  if (msg.includes('email-already-in-use')) return 'Este correo ya está registrado';
  if (msg.includes('weak-password')) return 'La contraseña debe tener al menos 6 caracteres';
  if (msg.includes('invalid-email')) return 'Correo electrónico inválido';
  if (msg.includes('network-request-failed')) return 'Sin conexión a internet';
  return 'Ocurrió un error. Por favor intenta de nuevo.';
}
