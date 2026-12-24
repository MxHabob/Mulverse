import {
  signApprovalCertificate,
  verifyApprovalCertificate,
} from "#lib/server/order-signing.js";

export type TelegramOrdersConfig = {
  botToken: string;
  adminChatId: string;
  adminIds: ReadonlySet<string>;
  webhookSecret: string;
};

export type TelegramOrderNotification = {
  orderId: string;
  appName: string;
  offerName: string;
  supplierCode?: string;
  quantity: number;
  totalFormatted: string;
  currency: string;
  warrantyDays?: number;
  walletLabel?: string;
  orderUrl: string;
  issuedAt: number;
};

type TelegramInlineButton = {
  text: string;
  callback_data: string;
};

export type TelegramWebhookUpdate = {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: { id?: number | string };
    from?: { id?: number | string; username?: string; first_name?: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    from: { id: number | string; username?: string; first_name?: string };
    data?: string;
    message?: {
      message_id: number;
      chat: { id: number | string };
      text?: string;
    };
  };
};

const SUPPLIER_NAME_BY_CODE: Readonly<Record<string, string>> = {
  "mulverse-RE": "Rainystore",
  "mulverse-HP": "HitMeow Shop",
  "mulverse-NL": "NovasubGlobal",
  "mulverse-ST": "StoreBat",
  "mulverse-PR": "ProdSeller",
  "mulverse-AS": "AI TOOLS (AIToolify Studio)",
};

export function resolveAdminSupplierDisplay(supplierCode?: string): string | undefined {
  const code = supplierCode?.trim();
  if (!code) return undefined;
  const realName = SUPPLIER_NAME_BY_CODE[code];
  return realName ? `${realName} (${code})` : code;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function formatUtcDate(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

function formatAdminTag(from: {
  id: number | string;
  username?: string;
  first_name?: string;
}): string {
  if (from.username) return `@${from.username}`;
  if (from.first_name) return from.first_name;
  return String(from.id);
}

export function resolveTelegramOrdersConfig(
  env: Record<string, string | undefined> = process.env,
): TelegramOrdersConfig | null {
  const botToken = env.MULVERSE_TELEGRAM_BOT_TOKEN?.trim() ?? "";
  const adminChatId = env.MULVERSE_TELEGRAM_ADMIN_CHAT_ID?.trim() ?? "";
  if (!botToken || !adminChatId) return null;

  const rawAdmins = env.MULVERSE_TELEGRAM_ADMIN_IDS?.trim() ?? "";
  const adminIds = new Set(
    rawAdmins
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const webhookSecret = env.MULVERSE_TELEGRAM_WEBHOOK_SECRET?.trim() ?? "";

  return { botToken, adminChatId, adminIds, webhookSecret };
}

async function callTelegramApi(
  botToken: string,
  method: string,
  payload: Record<string, unknown>,
  timeoutMs = 2500,
): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/${method}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    },
  );
  const data = (await response.json().catch(() => null)) as {
    ok?: boolean;
    result?: unknown;
    description?: string;
  } | null;
  return {
    ok: Boolean(response.ok && data?.ok),
    result: data?.result,
    description: data?.description,
  };
}

/**
 * Dispatches a new order card to the private Telegram Admin Group.
 * Non-blocking best-effort: never throws so WhatsApp checkout is never disrupted.
 */
export async function sendOrderToTelegramAdmin(
  order: TelegramOrderNotification,
  env: Record<string, string | undefined> = process.env,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const cfg = resolveTelegramOrdersConfig(env);
  if (!cfg) return { ok: false, skipped: true };

  const warrantyDays = Math.max(0, Math.floor(order.warrantyDays ?? 0));
  const adminSupplier = resolveAdminSupplierDisplay(order.supplierCode);
  const lines = [
    `🟡 <b>طلب جديد بانتظار الإيصال</b>`,
    `🆔 <code>#${escapeHtml(order.orderId)}</code>`,
    `📦 <b>المنتج:</b> ${escapeHtml(order.appName)} — ${escapeHtml(order.offerName)}`,
    adminSupplier
      ? `🏷 <b>المزود:</b> <code>${escapeHtml(adminSupplier)}</code>`
      : null,
    `🔢 <b>الكمية:</b> ${order.quantity}`,
    `💰 <b>الإجمالي:</b> <b>${escapeHtml(order.totalFormatted)}</b> (${escapeHtml(order.currency)})`,
    `🛡 <b>الضمان:</b> ${warrantyDays > 0 ? `${warrantyDays} يوم` : "بدون ضمان"}`,
    order.walletLabel
      ? `🏦 <b>المحفظة:</b> ${escapeHtml(order.walletLabel)}`
      : null,
    `🕒 <b>الوقت:</b> ${formatUtcDate(order.issuedAt)}`,
    `🔗 <a href="${escapeHtml(order.orderUrl)}">رابط التحقق من الإيصال</a>`,
  ].filter(Boolean);

  const inline_keyboard: TelegramInlineButton[][] = [
    [
      {
        text: "✅ اعتماد وتفعيل",
        callback_data: `mv:approve:${order.orderId}:${warrantyDays}`,
      },
      {
        text: "❌ رفض",
        callback_data: `mv:reject:${order.orderId}`,
      },
    ],
    [
      {
        text: "🗑 تجاهل (لم يدفع)",
        callback_data: `mv:ignore:${order.orderId}`,
      },
    ],
  ];

  try {
    const res = await callTelegramApi(
      cfg.botToken,
      "sendMessage",
      {
        chat_id: cfg.adminChatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard },
      },
      2500,
    );
    return res.ok ? { ok: true } : { ok: false, error: res.description };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "telegram_error",
    };
  }
}

function extractOrderUrlFromText(text: string): string | undefined {
  const match = text.match(/https?:\/\/\S+\/order\?k=[^\s<>"']+/i);
  return match?.[0];
}

function replaceStatusHeader(originalText: string, newHeader: string): string {
  const lines = originalText.split("\n");
  if (lines.length === 0) return newHeader;
  lines[0] = newHeader;
  return lines.join("\n");
}

function isAuthorizedAdmin(
  cfg: TelegramOrdersConfig,
  chatId: number | string | undefined,
  userId: number | string | undefined,
): boolean {
  if (String(chatId ?? "") !== cfg.adminChatId) return false;
  if (cfg.adminIds.size > 0 && !cfg.adminIds.has(String(userId ?? ""))) {
    return false;
  }
  return true;
}

/**
 * Processes Telegram Bot webhook updates (admin button clicks & `/verify` commands).
 */
export async function handleTelegramWebhookUpdate(
  update: TelegramWebhookUpdate,
  env: Record<string, string | undefined> = process.env,
): Promise<{ handled: boolean; action?: string }> {
  const cfg = resolveTelegramOrdersConfig(env);
  if (!cfg) return { handled: false };

  // 1. Handle `/verify <url_or_cert>` admin command
  if (update.message?.text && isAuthorizedAdmin(cfg, update.message.chat?.id, update.message.from?.id)) {
    const text = update.message.text.trim();
    if (text.startsWith("/verify")) {
      const arg = text.replace(/^\/verify(@\S+)?\s*/i, "").trim();
      if (!arg) {
        await callTelegramApi(cfg.botToken, "sendMessage", {
          chat_id: cfg.adminChatId,
          reply_to_message_id: update.message.message_id,
          text: "أرسل الأمر متبوعاً برابط الطلب أو كود الشهادة، مثال:\n/verify https://store.mulverse.com/order?k=...&cert=...",
        });
        return { handled: true, action: "verify_help" };
      }

      let certParam: string | null = arg;
      let orderIdHint: string | undefined;
      try {
        if (arg.includes("http")) {
          const parsedUrl = new URL(arg);
          certParam = parsedUrl.searchParams.get("cert");
          const kParam = parsedUrl.searchParams.get("k");
          if (kParam?.includes(".")) {
            const decoded = Buffer.from(
              kParam.slice(0, kParam.lastIndexOf(".")),
              "base64url",
            ).toString("utf8");
            const parts = decoded.split("|");
            if (parts[0] === "v3") orderIdHint = parts[1];
          }
        }
      } catch {
        // treat arg as raw cert token
      }

      const cert = verifyApprovalCertificate(certParam, orderIdHint, env);
      const replyText = cert
        ? `✅ شهادة اعتماد صالحة\nرقم الطلب: #${cert.orderId}\nالحالة: ${cert.status}\nتاريخ الاعتماد: ${formatUtcDate(cert.approvedAt)}${
            cert.warrantyEndsAt
              ? `\nنهاية الضمان: ${formatUtcDate(cert.warrantyEndsAt)}`
              : ""
          }${cert.adminTag ? `\nبواسطة: ${cert.adminTag}` : ""}`
        : "❌ لا توجد شهادة اعتماد صالحة في هذا الرابط/الكود (أو تم التلاعب به).";

      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cfg.adminChatId,
        reply_to_message_id: update.message.message_id,
        text: replyText,
      });
      return { handled: true, action: "verify" };
    }
    return { handled: false };
  }

  // 2. Handle Inline Keyboard callbacks
  const cb = update.callback_query;
  if (!cb || !cb.message || !cb.data) return { handled: false };

  if (!isAuthorizedAdmin(cfg, cb.message.chat.id, cb.from.id)) {
    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "غير مصرح لك بهذا الإجراء.",
      show_alert: true,
    });
    return { handled: false };
  }

  const parts = cb.data.split(":");
  if (parts[0] !== "mv" || parts.length < 3) return { handled: false };

  const action = parts[1] ?? "";
  const orderId = parts[2] ?? "";
  const extra = parts[3];
  const adminTag = formatAdminTag(cb.from);
  const currentText = cb.message.text ?? `#${orderId}`;
  const nowSec = Math.floor(Date.now() / 1000);

  if (action === "approve") {
    if (currentText.includes("✅ معتمد ومفعّل")) {
      await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "تم اعتماد هذا الطلب مسبقاً.",
      });
      return { handled: true, action: "already_approved" };
    }

    const warrantyDays = Math.max(0, Number.parseInt(extra ?? "0", 10) || 0);
    const warrantyEndsAt =
      warrantyDays > 0 ? nowSec + warrantyDays * 86_400 : undefined;
    const cert = signApprovalCertificate(
      {
        orderId,
        status: "approved",
        approvedAt: nowSec,
        warrantyEndsAt,
        adminTag,
      },
      env,
    );

    const updatedBody = [
      replaceStatusHeader(currentText, "✅ معتمد ومفعّل"),
      `──────────────`,
      `👮 بواسطة: ${adminTag}`,
      `📅 وقت الاعتماد: ${formatUtcDate(nowSec)}`,
      warrantyEndsAt
        ? `🛡 ينتهي الضمان: ${formatUtcDate(warrantyEndsAt)}`
        : `🛡 الضمان: بدون ضمان`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "🔄 استبدال ضمان",
              callback_data: `mv:replace:${orderId}:${warrantyEndsAt ?? 0}`,
            },
            {
              text: "💸 استرجاع",
              callback_data: `mv:refund:${orderId}`,
            },
          ],
        ],
      },
    });

    const baseOrderUrl = extractOrderUrlFromText(currentText);
    if (baseOrderUrl) {
      const sep = baseOrderUrl.includes("?") ? "&" : "?";
      const certifiedUrl = `${baseOrderUrl}${sep}cert=${cert}`;
      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cb.message.chat.id,
        reply_to_message_id: cb.message.message_id,
        text: `🎓 رابط شهادة الاعتماد للعميل (#${orderId}):\n${certifiedUrl}`,
        disable_web_page_preview: true,
      });
    }

    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: `تم اعتماد الطلب #${orderId}`,
    });
    return { handled: true, action: "approve" };
  }

  if (action === "replace") {
    const warrantyEndsAt = Number.parseInt(extra ?? "0", 10) || 0;
    const isExpired = warrantyEndsAt > 0 && nowSec > warrantyEndsAt;
    const updatedBody = [
      currentText,
      `🔄 استبدال ضمان (${formatUtcDate(nowSec)}) بواسطة ${adminTag}${
        isExpired ? " ⚠️ (بعد انتهاء الضمان)" : ""
      }`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "🔄 استبدال ضمان",
              callback_data: `mv:replace:${orderId}:${warrantyEndsAt}`,
            },
            {
              text: "💸 استرجاع",
              callback_data: `mv:refund:${orderId}`,
            },
          ],
        ],
      },
    });
    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "تم تسجيل الاستبدال في السجل.",
    });
    return { handled: true, action: "replace" };
  }

  if (action === "reject" || action === "ignore" || action === "refund") {
    const header =
      action === "reject"
        ? "❌ مرفوض"
        : action === "refund"
          ? "💸 مسترجع"
          : "🗑 متجاهل (لم يدفع)";
    const updatedBody = [
      replaceStatusHeader(currentText, header),
      `👮 بواسطة: ${adminTag} (${formatUtcDate(nowSec)})`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      disable_web_page_preview: true,
    });
    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: `تم تحديث حالة الطلب #${orderId}`,
    });
    return { handled: true, action };
  }

  return { handled: false };
}
