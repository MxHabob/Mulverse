export const isLocalCommerceMode =
  import.meta.env.VITE_COMMERCE_LOCAL_MODE === "true" ||
  (import.meta.env.VITE_API_BASE_URL ?? "").trim() === "/local-api";

export const localApiBaseUrl = isLocalCommerceMode
  ? "/local-api"
  : (import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com").replace(
      /\/+$/,
      "",
    );
