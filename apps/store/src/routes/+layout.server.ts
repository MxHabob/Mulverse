import {
  getActiveStoreCatalog,
  getStoreSiteOrigin,
} from "#lib/server/store-mode.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ url }) => {
  const { catalog, isPreviewMode } = getActiveStoreCatalog();
  const siteOrigin = getStoreSiteOrigin(url.origin);

  return {
    apps: catalog.apps.filter((app) => app.status !== "draft"),
    categories: catalog.categories,
    isPreviewMode,
    siteOrigin,
  };
};
