import { create } from "zustand";
import { getMe, login, logout, register } from "../api/auth";
import type { UserOut } from "../api/auth";
import { getToken } from "../api/client";

interface AuthState {
  user: UserOut | null;
  loading: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  error: null,

  bootstrap: async () => {
    if (!getToken()) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const user = await getMe();
      set({ user, loading: false, error: null });
    } catch {
      logout();
      set({ user: null, loading: false });
    }
  },

  signIn: async (email, password) => {
    set({ error: null });
    const user = await login(email, password);
    set({ user });
  },

  signUp: async (email, password) => {
    set({ error: null });
    const user = await register(email, password);
    set({ user });
  },

  signOut: () => {
    logout();
    set({ user: null });
  },
}));
