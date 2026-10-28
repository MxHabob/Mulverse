import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '@mulverse/sdk';
import { client } from './api';

// ==========================================
// 1. UI & Platform Tenant Store (Zustand)
// ==========================================
interface PlatformState {
  selectedApplicationId: string | null;
  selectedCustomerId: string | null;
  searchQuery: string;
  setSelectedApplicationId: (id: string | null) => void;
  setSelectedCustomerId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
}

export const usePlatformStore = create<PlatformState>((set) => ({
  selectedApplicationId: null,
  selectedCustomerId: null,
  searchQuery: '',
  setSelectedApplicationId: (id) => set({ selectedApplicationId: id }),
  setSelectedCustomerId: (id) => set({ selectedCustomerId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
}));

// ==========================================
// 2. Authentication Store (Zustand + Persist)
// ==========================================
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      setAuth: (user, token) => {
        client.setConfig({
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        set({ user, token, isAuthenticated: true, isLoading: false });
      },
      setUser: (user) => set({ user }),
      setLoading: (isLoading) => set({ isLoading }),
      logout: () => {
        client.setConfig({ headers: {} });
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      },
    }),
    {
      name: 'mulverse_auth_store',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          client.setConfig({
            headers: {
              Authorization: `Bearer ${state.token}`,
            },
          });
        }
      },
    }
  )
);
