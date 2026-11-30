export function isSvgMarkup(value: string): boolean {
  return /^\s*<svg(?:\s[^>]*)?(?:\/>|>[\s\S]*<\/svg>)\s*$/i.test(value);
}

export function isHexColor(value: string): boolean {
  return /^#[\da-f]{6}$/i.test(value);
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
