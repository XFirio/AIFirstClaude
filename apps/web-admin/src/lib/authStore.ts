'use client';

import { create } from 'zustand';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type AdminRole = 'super_admin' | 'dispatcher';

export interface AdminUser {
  uid: string;
  email: string | null;
  name: string;
  role: AdminRole;
}

interface AuthState {
  user: AdminUser | null;
  firebaseUser: User | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  init: () => () => void;
}

export const useAdminAuthStore = create<AuthState>((set) => ({
  user: null,
  firebaseUser: null,
  loading: false,
  error: null,
  initialized: false,

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
      if (!userDoc.exists()) throw new Error('Usuario no encontrado');
      const data = userDoc.data();
      const role = data['role'] as string;
      if (role !== 'super_admin' && role !== 'dispatcher') {
        await firebaseSignOut(auth);
        throw new Error('No tienes permisos de administrador');
      }
      set({
        firebaseUser: cred.user,
        user: { uid: cred.user.uid, email: cred.user.email, name: data['name'], role: role as AdminRole },
        loading: false,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar sesión';
      set({ error: msg, loading: false });
      throw err;
    }
  },

  signOut: async () => {
    await firebaseSignOut(auth);
    set({ user: null, firebaseUser: null });
  },

  clearError: () => set({ error: null }),

  init: () => {
    return onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          const role = data['role'] as string;
          if (role === 'super_admin' || role === 'dispatcher') {
            set({
              firebaseUser: fbUser,
              user: { uid: fbUser.uid, email: fbUser.email, name: data['name'], role: role as AdminRole },
              initialized: true,
            });
            return;
          }
        }
        await firebaseSignOut(auth);
      }
      set({ firebaseUser: null, user: null, initialized: true });
    });
  },
}));
