import { getLocale } from "#lib/paraglide/runtime.js";

export function isAr(): boolean {
  return getLocale() === "ar";
}

export function l(ar?: string | null, en?: string | null): string {
  const arabic = ar?.trim() ?? "";
  const english = en?.trim() ?? "";
  if (isAr()) return arabic || english;
  return english || arabic;
}

export function formatDate(
  value?: string | Date | null,
  _mode?: string,
  opts?: Intl.DateTimeFormatOptions,
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(
    isAr() ? "ar-YE" : "en-US",
    opts ?? {
      year: "numeric",
      month: "short",
      day: "numeric",
    },
  ).format(date);
}

export function suggestLocalTranslation(text: string): string {
  return text.trim();
}
