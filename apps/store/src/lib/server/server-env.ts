import fs from "node:fs";
import path from "node:path";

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

function readLocalDotEnv(): Record<string, string> {
  const directories = [
    process.cwd(),
    path.resolve(process.cwd(), "apps/store"),
  ];
  const candidates = directories.flatMap((directory) => [
    path.resolve(directory, ".env"),
    path.resolve(directory, ".env.local"),
  ]);
  const local: Record<string, string> = {};
  for (const candidate of new Set(candidates)) {
    try {
      if (fs.existsSync(candidate)) {
        Object.assign(local, parseDotEnv(fs.readFileSync(candidate, "utf8")));
      }
    } catch {
      // ignore unreadable local env file
    }
  }
  return local;
}

export function shouldReadLocalEnv(
  env: Record<string, string | undefined>,
): boolean {
  return !(
    env.NODE_ENV === "production" ||
    env.VERCEL === "1" ||
    env.VERCEL_ENV ||
    env.CI ||
    env.MULVERSE_STORE_MODE === "production" ||
    env.MULVERSE_STORE_MODE === "commercial"
  );
}

/**
 * Returns server-only environment variables (`process.env` takes precedence,
 * with local `.env` and `.env.local` fallback during preview/dev).
 */
export function getServerEnv(): Record<string, string | undefined> {
  const local = shouldReadLocalEnv(process.env) ? readLocalDotEnv() : {};
  const merged: Record<string, string | undefined> = { ...local };
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}
