import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '@mulverse/sdk';
import { client } from './api';

// ==========================================
// 1. UI & Platform Tenant Store (Zustand)
// ==========================================
interface PlatformState {
  selectedProductId: string | null;
  selectedOrgId: string | null;
  searchQuery: string;
  setSelectedProductId: (id: string | null) => void;
  setSelectedOrgId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
}

export const usePlatformStore = create<PlatformState>((set) => ({
  selectedProductId: null,
  selectedOrgId: null,
  searchQuery: '',
  setSelectedProductId: (id) => set({ selectedProductId: id }),
  setSelectedOrgId: (id) => set({ selectedOrgId: id }),
  setSearchQuery: (query) => set({ searchQuery: query }),
}));

interface UiState {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    }),
    {
      name: 'mulverse_ui_store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ sidebarCollapsed: state.sidebarCollapsed }),
    },
  ),
);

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
