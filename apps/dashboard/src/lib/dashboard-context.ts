import type { User } from '@mulverse/sdk';
import type { DashboardRecord } from '#lib/dashboard-api.js';

export type CreateKind = 'applications' | 'customers';
export type ToastKind = 'success' | 'error';
export type DashboardLocale = 'en' | 'ar';

export type DashboardState = {
  searchQuery: string;
  applications: DashboardRecord[];
  user: User | null;
  ready: boolean;
  createOpen: boolean;
  createKind: CreateKind;
  toastMessage: string;
  toastKind: ToastKind;
  syncing: boolean;
  darkTheme: boolean;
  locale: { current: DashboardLocale };
  mobileNavOpen: boolean;
  dataVersion: number;
};

export type DashboardContext = {
  state: DashboardState;
  openCreate: (kind?: CreateKind) => void;
  closeCreate: () => void;
  notify: (message: string, kind?: ToastKind) => void;
  closeNav: () => void;
  toggleTheme: () => void;
  toggleLocale: () => void;
  syncPlatform: () => Promise<void>;
  logout: () => Promise<void>;
};

export const DASHBOARD_CONTEXT = Symbol('mulverse-dashboard');
