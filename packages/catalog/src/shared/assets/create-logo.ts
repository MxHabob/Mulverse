import { isHexColor } from "./svg.js";
import type { Brand } from "../types.js";

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (character) => {
    switch (character) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      default:
        return "&apos;";
    }
  });
}

function color(value: string): string {
  if (!isHexColor(value)) {
    throw new TypeError(
      `Logo colors must use six-digit hex notation: "${value}".`,
    );
  }
  return value;
}

export function createLogoSvg(brand: Brand, label: string): string {
  const background = color(brand.background);
  const foreground = color(brand.foreground);
  const monogram = escapeXml(brand.monogram);
  const accessibleLabel = escapeXml(label);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="${accessibleLabel}"><rect width="96" height="96" rx="20" fill="${background}"/><text x="48" y="52%" dominant-baseline="middle" text-anchor="middle" fill="${foreground}" font-family="system-ui,sans-serif" font-size="32" font-weight="700">${monogram}</text></svg>`;
}
