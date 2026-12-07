import { error } from "@sveltejs/kit";
import { locales } from "#lib/paraglide/runtime.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ params }) => {
  if (params.locale && !locales.some((locale) => locale === params.locale)) {
    error(404, "Unsupported locale");
  }
};

export const trailingSlash = "never";
