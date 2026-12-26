import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";

function messageVariables(locale: "ar" | "en") {
  const raw = readFileSync(
    new URL(`../../messages/${locale}.json`, import.meta.url),
    "utf8",
  );
  const entries = Object.entries(JSON.parse(raw) as Record<string, string>);
  const keys = [...raw.matchAll(/^\s*"([^"]+)"\s*:/gm)].map(
    (match) => match[1],
  );
  assert.equal(keys.length, entries.length, `Duplicate messages in ${locale}`);
  return Object.fromEntries(
    entries.map(([key, value]) => {
      assert.ok(value.trim(), `${locale}.${key} is empty`);
      const variables = [...value.matchAll(/\{(\w+)\}/g)].map(
        (match) => match[1],
      );
      return [key, [...new Set(variables)].sort()];
    }),
  );
}

it("keeps Arabic and English message keys and named parameters aligned", () => {
  assert.deepEqual(messageVariables("ar"), messageVariables("en"));
});

it("keeps free-trial and provider labels available in both locales", () => {
  for (const locale of ["ar", "en"] as const) {
    const messages = messageVariables(locale);
    for (const key of [
      "store_trial_badge",
      "store_trial_notice",
      "store_trial_cta",
      "store_provider_label",
    ]) {
      assert.ok(key in messages, `${locale}.${key} is missing`);
    }
  }
});
