// src/store/auth.ts
import axios from 'axios';
import { create } from 'zustand';
import type { User } from '@/types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
let storageSyncRegistered = false;

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  logout: () => Promise<void>;
  initializeAuth: () => void;
  syncFromStorage: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,

  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    set({ accessToken, refreshToken, isAuthenticated: true });
  },

  setUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  clearAuth: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
  },

  logout: async () => {
    const accessToken = localStorage.getItem('accessToken') || get().accessToken;

    // Clear local auth state first to avoid route-guard races.
    get().clearAuth();

    if (!accessToken) return;

    try {
      await axios.post(
        `${API_BASE_URL}/users/logout`,
        {},
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );
    } catch (error) {
      console.warn('Logout request failed, local auth already cleared.', error);
    }
  },

  initializeAuth: () => {
    get().syncFromStorage();
  },

  syncFromStorage: () => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');

    if (accessToken && refreshToken) {
      let user: User | null = null;
      if (userStr) {
        try {
          user = JSON.parse(userStr) as User;
        } catch {
          localStorage.removeItem('user');
        }
      }
      set({ accessToken, refreshToken, user, isAuthenticated: true });
      return;
    }

    set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false });
  },
}));

// Initialize persisted auth state when store is created.
useAuthStore.getState().initializeAuth();

if (typeof window !== 'undefined' && !storageSyncRegistered) {
  storageSyncRegistered = true;
  window.addEventListener('storage', (event) => {
    if (!event.key || ['accessToken', 'refreshToken', 'user'].includes(event.key)) {
      useAuthStore.getState().syncFromStorage();
    }
  });
}
