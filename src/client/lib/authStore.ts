import { create } from 'zustand';
import { api, type AuthUser } from './api';

export interface AuthState {
  user: AuthUser | null;
  hydrated: boolean;
  loading: boolean;
  hydrate: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (name: string, email: string, password: string) => Promise<AuthUser>;
  enterAsJudge: (label?: string) => Promise<AuthUser>;
  updateProfile: (name: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  hydrated: false,
  loading: false,

  hydrate: async () => {
    try {
      const res = await api.authMe();
      set({ user: res.data.user, hydrated: true });
    } catch {
      set({ user: null, hydrated: true });
    }
  },

  signIn: async (email, password) => {
    set({ loading: true });
    try {
      const res = await api.authSignIn({ email, password });
      set({ user: res.data.user, hydrated: true, loading: false });
      return res.data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  signUp: async (name, email, password) => {
    set({ loading: true });
    try {
      const res = await api.authSignUp({ name, email, password });
      set({ user: res.data.user, hydrated: true, loading: false });
      return res.data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  enterAsJudge: async (label) => {
    set({ loading: true });
    try {
      const res = await api.authJudgeGuest(label);
      set({ user: res.data.user, hydrated: true, loading: false });
      return res.data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  updateProfile: async (name) => {
    set({ loading: true });
    try {
      const res = await api.authUpdateProfile(name);
      set({ user: res.data.user, loading: false });
      return res.data.user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  signOut: async () => {
    set({ loading: true });
    try {
      await api.authSignOut();
    } finally {
      set({ user: null, hydrated: true, loading: false });
    }
  },
}));
