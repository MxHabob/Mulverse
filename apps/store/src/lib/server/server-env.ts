import fs from "node:fs";
import path from "node:path";

let cachedLocalEnv: Record<string, string> | null = null;

function parseDotEnv(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) result[key] = val;
  }
  return result;
}

function readLocalDotEnvOnce(): Record<string, string> {
  if (cachedLocalEnv) return cachedLocalEnv;
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
    cachedLocalEnv = {};
    return cachedLocalEnv;
  }
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), "apps/store/.env.local"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        cachedLocalEnv = parseDotEnv(fs.readFileSync(candidate, "utf8"));
        return cachedLocalEnv;
      }
    } catch {
      // ignore unreadable local env file
    }
  }
  cachedLocalEnv = {};
  return cachedLocalEnv;
}

/**
 * Returns server-only environment variables (`process.env` takes precedence,
 * with local `.env.local` fallback during local preview/dev).
 */
export function getServerEnv(): Record<string, string | undefined> {
  const local = readLocalDotEnvOnce();
  const merged: Record<string, string | undefined> = { ...local };
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}
