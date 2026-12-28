export const orgContext = {
  currentOrgId: "mulverse",
  primaryColor: "#2b59ff",
  name: "Mulverse",
  nameAr: "مالفيرس",
  logo: "",
  baseCurrency: "YER",
  activeOrg: {
    id: "mulverse",
    name: "Mulverse",
    name_ar: "مالفيرس",
    name_en: "Mulverse",
    logo_url: "",
    primary_color: "#2b59ff",
  },
};

export const confirmStore = {
  async confirm(options: {
    title?: string;
    message?: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    variant?: string;
  }): Promise<boolean> {
    if (typeof window === "undefined") return false;
    const text = [options.title, options.message ?? options.description]
      .filter(Boolean)
      .join("\n");
    return window.confirm(text || "Are you sure?");
  },
  async prompt(options: {
    title?: string;
    message?: string;
    description?: string;
    defaultValue?: string;
    confirmText?: string;
    cancelText?: string;
    variant?: string;
  }): Promise<string | null> {
    if (typeof window === "undefined") return null;
    const text = [options.title, options.message ?? options.description]
      .filter(Boolean)
      .join("\n");
    return window.prompt(text || "", options.defaultValue ?? "");
  },
};

export const tabsStore = {
  activeTabId: "",
  updateCurrentTitle(_title: string) {},
  closeCurrent() {},
  markNextNavigationAsNewTab(_href?: string) {},
  registerDraftCleanup(_id: string, _fn: () => void) {
    return () => {};
  },
  setRouteTitle(_orgId: string, _path: string, _title: string) {},
};

export function useUnsavedGuard(
  _opts:
    | (() => boolean)
    | {
        preserveDraftOnTabSwitch?: boolean;
        onSave?: () => void;
        onDiscard?: () => void;
      },
) {
  return {
    setDirty(_dirty: boolean) {},
    destroy() {},
  };
}
