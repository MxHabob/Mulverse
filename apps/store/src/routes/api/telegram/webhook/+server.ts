import { timingSafeEqual } from "node:crypto";
import { json, type RequestHandler } from "@sveltejs/kit";
import { getServerEnv } from "#lib/server/server-env.js";
import {
  handleTelegramWebhookUpdate,
  resolveTelegramOrdersConfig,
  type TelegramWebhookUpdate,
} from "#lib/server/telegram-orders.js";

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const POST: RequestHandler = async ({ request }) => {
  const env = getServerEnv();
  const cfg = resolveTelegramOrdersConfig(env);
  if (!cfg || !cfg.webhookSecret) {
    return json({ error: "Telegram webhook not configured" }, { status: 503 });
  }

  const providedSecret =
    request.headers.get("x-telegram-bot-api-secret-token")?.trim() ?? "";
  if (!providedSecret || !secretMatches(providedSecret, cfg.webhookSecret)) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  let update: TelegramWebhookUpdate = {};
  try {
    update = (await request.json()) as TelegramWebhookUpdate;
  } catch {
    return json({ error: "Invalid payload" }, { status: 400 });
  }

  const result = await handleTelegramWebhookUpdate(update, env);
  return json({ ok: true, ...result });
};
