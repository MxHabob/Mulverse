import type { User } from "@mulverse/sdk";

export type ToastKind = "success" | "error";
export type DashboardLocale = "en" | "ar";

export type DashboardState = {
  user: User | null;
  authenticated: boolean;
  ready: boolean;
  toastMessage: string;
  toastKind: ToastKind;
  syncing: boolean;
  darkTheme: boolean;
  locale: { current: DashboardLocale };
};

export type DashboardContext = {
  state: DashboardState;
  notify: (message: string, kind?: ToastKind) => void;
  toggleTheme: () => void;
  toggleLocale: () => void;
  syncPlatform: () => Promise<void>;
  logout: () => Promise<void>;
};

export const DASHBOARD_CONTEXT = Symbol("mulverse-commerce");
