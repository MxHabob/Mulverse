import { goto } from "$app/navigation";
import { createMutation, useQueryClient } from "@tanstack/svelte-query";
import { fromStore } from "svelte/store";
import type { User } from "@mulverse/sdk";
import {
  getLocale,
  getTextDirection,
  setLocale,
} from "#lib/paraglide/runtime.js";
import { m } from "#lib/paraglide/messages.js";
import { commerceQueryKeys } from "../commerce-queries.js";
import { isLocalCommerceMode } from "../local-mode.js";
import {
  platformConnectionMutationOptions,
  platformQueryKeys,
} from "../queries.js";
import { auth, clearSession, restoreSession } from "./auth.js";
import { syncFaviconTheme } from "./brand-favicon.js";
import type { DashboardContext, DashboardLocale } from "./dashboard-context.js";

const THEME_STORAGE_KEY = "mulverse-commerce-theme";

export function createCommerceController() {
  const authState = fromStore(auth);
  const state = $state({
    user: null as User | null,
    authenticated: false,
    ready: false,
    toastMessage: "",
    toastKind: "success" as DashboardContext["state"]["toastKind"],
    syncing: false,
    darkTheme: false,
    locale: { current: "en" as DashboardLocale },
  });
  const queryClient = useQueryClient();
  const connectionMutation = createMutation(() =>
    platformConnectionMutationOptions(),
  );
  let toastTimer: ReturnType<typeof setTimeout>;

  function notify(
    message: string,
    kind: DashboardContext["state"]["toastKind"] = "success",
  ): void {
    state.toastMessage =
      kind === "error" &&
      state.locale.current === "ar" &&
      /^[A-Za-z]/.test(message)
        ? m.dashboard_action_failed()
        : message;
    state.toastKind = kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      state.toastMessage = "";
    }, 4200);
  }

  function toggleTheme(): void {
    state.darkTheme = !state.darkTheme;
    document.documentElement.classList.toggle("dark", state.darkTheme);
    document.documentElement.classList.toggle("light", !state.darkTheme);
    localStorage.setItem(THEME_STORAGE_KEY, state.darkTheme ? "dark" : "light");
    syncFaviconTheme(state.darkTheme);
  }

  function toggleLocale(): void {
    const locale: DashboardLocale = state.locale.current === "en" ? "ar" : "en";
    setLocale(locale, { reload: false });
    state.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);
  }

  async function syncPlatform(): Promise<void> {
    state.syncing = true;
    try {
      if (isLocalCommerceMode) {
        await fetch("/local-api/api/v1/admin/commerce/accounts/sync-all", {
          method: "POST",
        });
      } else {
        await connectionMutation.mutateAsync();
      }
      await queryClient.invalidateQueries({ queryKey: platformQueryKeys.all });
      await queryClient.invalidateQueries({ queryKey: commerceQueryKeys.all });
      notify(m.dashboard_sync_success());
    } catch (reason) {
      notify(
        reason instanceof Error ? reason.message : m.dashboard_sync_error(),
        "error",
      );
    } finally {
      state.syncing = false;
    }
  }

  async function logout(): Promise<void> {
    await clearSession();
    await goto("/login", { replaceState: true });
  }

  const context: DashboardContext = {
    state,
    notify,
    toggleTheme,
    toggleLocale,
    syncPlatform,
    logout,
  };

  $effect(() => {
    state.ready = authState.current.ready;
    state.user = authState.current.user;
    state.authenticated = Boolean(authState.current.token);
    if (!authState.current.token && authState.current.ready) {
      void goto("/login", { replaceState: true });
    }
  });

  function mount(): () => void {
    restoreSession();
    const locale = getLocale() as DashboardLocale;
    state.locale.current = locale;
    document.documentElement.lang = locale;
    document.documentElement.dir = getTextDirection(locale);

    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    state.darkTheme =
      storedTheme === "dark" ||
      (storedTheme !== "light" && systemTheme.matches);
    document.documentElement.classList.toggle("dark", state.darkTheme);
    document.documentElement.classList.toggle("light", !state.darkTheme);
    syncFaviconTheme(state.darkTheme);

    const onThemeChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem(THEME_STORAGE_KEY)) return;
      state.darkTheme = event.matches;
      document.documentElement.classList.toggle("dark", event.matches);
      document.documentElement.classList.toggle("light", !event.matches);
      syncFaviconTheme(event.matches);
    };
    systemTheme.addEventListener("change", onThemeChange);

    return () => {
      systemTheme.removeEventListener("change", onThemeChange);
      clearTimeout(toastTimer);
    };
  }

  return { state, context, mount };
}
