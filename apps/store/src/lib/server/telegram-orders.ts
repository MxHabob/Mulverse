import {
  signApprovalCertificate,
  verifyApprovalCertificate,
  verifyV3OrderToken,
} from "#lib/server/order-signing.js";
import {
  getStoreStatsSummary,
  recordStoreOrderDecision,
} from "#lib/server/redis.js";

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
  landedCostYer?: number;
  netProfitYer?: number;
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
      entities?: Array<{ type: string; url?: string }>;
    };
  };
};

const SUPPLIER_NAME_BY_CODE: Readonly<Record<string, string>> = {
  "mulverse-RE": "@Rainnystorebot",
  "mulverse-HP": "@PremiKeyBot",
  "mulverse-CO3": "Canboso #3",
  "mulverse-NL": "@Novasubglo_bot",
  "mulverse-SD": "Sajid Official",
  "mulverse-ST": "@storeBatmanBot",
  "mulverse-SY": "Scoopy",
  "mulverse-PD": "Pai World",
  "mulverse-PR": "@ProdSellerBot",
  "mulverse-AS": "@aitoolify_bot",
};

export function resolveAdminSupplierDisplay(
  supplierCode?: string,
): string | undefined {
  const code = supplierCode?.trim();
  if (!code) return undefined;
  return SUPPLIER_NAME_BY_CODE[code] ?? code;
}

function formatProductDisplay(appName: string, offerName: string): string {
  const cleanApp = appName.trim();
  const cleanOffer = offerName.trim();
  if (!cleanApp) return cleanOffer;
  if (!cleanOffer) return cleanApp;
  if (cleanOffer.toLowerCase().startsWith(cleanApp.toLowerCase())) {
    return cleanOffer;
  }
  return `${cleanApp} — ${cleanOffer}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function formatUtcDate(epochSeconds: number): string {
  return (
    new Date(epochSeconds * 1000).toISOString().slice(0, 16).replace("T", " ") +
    " UTC"
  );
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
  const productDisplay = formatProductDisplay(order.appName, order.offerName);
  const lines = [
    `🟡 <b>طلب جديد بانتظار الإيصال</b>`,
    `🆔 #<code>${escapeHtml(order.orderId)}</code>`,
    ``,
    `📦 <b>المنتج:</b> ${escapeHtml(productDisplay)}`,
    adminSupplier ? `🏷 <b>المزود:</b> ${escapeHtml(adminSupplier)}` : null,
    `🔢 <b>الكمية:</b> ${order.quantity}`,
    `💰 <b>الإجمالي:</b> <b>${escapeHtml(order.totalFormatted)}</b>`,
    order.landedCostYer !== undefined && order.netProfitYer !== undefined
      ? `📊 <b>التكلفة / صافي الربح:</b> ${order.landedCostYer.toLocaleString("en-US")} ر.ي / <b>+${order.netProfitYer.toLocaleString("en-US")} ر.ي</b>`
      : null,
    `🛡 <b>الضمان:</b> ${warrantyDays > 0 ? `${warrantyDays} يوم` : "بدون ضمان"}`,
    order.walletLabel
      ? `🏦 <b>المحفظة:</b> ${escapeHtml(order.walletLabel)}`
      : null,
    `🕒 <b>الوقت:</b> ${formatUtcDate(order.issuedAt)}`,
    `🔗 <a href="${escapeHtml(order.orderUrl)}">رابط التحقق من الإيصال</a>`,
  ].filter((line): line is string => line !== null);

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

function extractOrderUrlFromMessage(
  text: string,
  entities?: Array<{ type: string; url?: string }>,
): string | undefined {
  const fromEntity = entities?.find(
    (e) => e.type === "text_link" && e.url?.includes("/order?k="),
  )?.url;
  if (fromEntity) return fromEntity;
  const match = text.match(/https?:\/\/\S+\/order\?k=[^\s<>"']+/i);
  return match?.[0];
}

function formatCardLinesAsHtml(
  originalText: string,
  newHeader?: string,
  orderUrl?: string,
): string {
  const lines = originalText.split("\n");
  if (newHeader && lines.length > 0) {
    lines[0] = newHeader;
  }

  return lines
    .map((line, index) => {
      if (index === 0) {
        return `<b>${escapeHtml(line)}</b>`;
      }
      if (line.includes("رابط التحقق من الإيصال") && orderUrl) {
        return `🔗 <a href="${escapeHtml(orderUrl)}">رابط التحقق من الإيصال</a>`;
      }
      const escaped = escapeHtml(line);
      // Make order IDs copy-on-tap without the '#' prefix
      const withCopyableId = escaped.replace(
        /#([A-Z0-9-]{6,})/g,
        "#<code>$1</code>",
      );
      // Bold Arabic/label prefixes only (skip URL schemes like https:)
      if (/^https?:/i.test(line.trim())) {
        return withCopyableId;
      }
      return withCopyableId.replace(/^([^:]{2,26}:)/, "<b>$1</b>");
    })
    .join("\n");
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
  if (
    update.message?.text &&
    isAuthorizedAdmin(cfg, update.message.chat?.id, update.message.from?.id)
  ) {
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
      let orderDigestHint: string | undefined;
      let tamperedUrl = false;
      try {
        if (arg.includes("http")) {
          const parsedUrl = new URL(arg);
          certParam = parsedUrl.searchParams.get("cert");
          const kParam = parsedUrl.searchParams.get("k");
          if (kParam) {
            const verifiedK = verifyV3OrderToken(kParam, env);
            if (!verifiedK) {
              tamperedUrl = true;
            } else {
              orderIdHint = verifiedK.orderId;
              orderDigestHint = verifiedK.orderDigest;
            }
          }
        }
      } catch {
        // treat arg as raw cert token
      }

      const cert = tamperedUrl
        ? null
        : verifyApprovalCertificate(
            certParam,
            orderIdHint,
            env,
            orderDigestHint,
          );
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

    if (text === "/stats" || text === "/احصائيات") {
      const stats = await getStoreStatsSummary(env);
      const replyText = !stats.connected
        ? "⚠️ قاعدة بيانات Redis غير متصلة حالياً (تحقق من REDIS_URL)."
        : [
            "📊 <b>إحصائيات متجر مالفيرس</b>",
            "",
            `• <b>طلبات اليوم:</b> ${stats.todayOrders}`,
            `• <b>إجمالي الطلبات:</b> ${stats.totalOrders}`,
            `• <b>المعتمدة:</b> ${stats.decisions.approve ?? 0} | <b>المرفوضة:</b> ${stats.decisions.reject ?? 0}`,
            `• <b>المسترجعة:</b> ${stats.decisions.refund ?? 0} | <b>استبدالات الضمان:</b> ${stats.decisions.replace ?? 0}`,
            ...(stats.topApps.length > 0
              ? [
                  "",
                  "🔥 <b>أكثر التطبيقات طلباً:</b>",
                  ...stats.topApps
                    .slice(0, 5)
                    .map(
                      (item, idx) =>
                        `${idx + 1}. <code>${escapeHtml(item.key)}</code> (${item.score})`,
                    ),
                ]
              : []),
            ...(Object.keys(stats.wallets).length > 0
              ? [
                  "",
                  "💳 <b>المحافظ المستخدمة:</b>",
                  ...Object.entries(stats.wallets).map(
                    ([wallet, count]) =>
                      `• ${escapeHtml(wallet)}: ${count}`,
                  ),
                ]
              : []),
          ].join("\n");

      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cfg.adminChatId,
        reply_to_message_id: update.message.message_id,
        text: replyText,
        parse_mode: "HTML",
      });
      return { handled: true, action: "stats" };
    }

    if (text === "/top" || text === "/الاكثر") {
      const stats = await getStoreStatsSummary(env);
      const replyText = !stats.connected
        ? "⚠️ قاعدة بيانات Redis غير متصلة حالياً (تحقق من REDIS_URL)."
        : stats.topApps.length === 0
          ? "لا توجد طلبات مسجلة في Redis حتى الآن."
          : [
              "🏆 <b>أكثر 10 تطبيقات طلباً</b>",
              "",
              ...stats.topApps.map(
                (item, idx) =>
                  `${idx + 1}. <code>${escapeHtml(item.key)}</code> — ${item.score}`,
              ),
            ].join("\n");

      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cfg.adminChatId,
        reply_to_message_id: update.message.message_id,
        text: replyText,
        parse_mode: "HTML",
      });
      return { handled: true, action: "top" };
    }

    if (text === "/help" || text === "/الاوامر") {
      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cfg.adminChatId,
        reply_to_message_id: update.message.message_id,
        text: [
          "🤖 <b>أوامر بوت متجر مالفيرس</b>",
          "",
          "• <code>/stats</code> — إحصائيات الطلبات والقرارات والمحافظ",
          "• <code>/top</code> — أكثر 10 تطبيقات طلباً",
          "• <code>/verify &lt;رابط أو كود&gt;</code> — التحقق من شهادة اعتماد",
        ].join("\n"),
        parse_mode: "HTML",
      });
      return { handled: true, action: "help" };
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

    const baseOrderUrl = extractOrderUrlFromMessage(
      currentText,
      cb.message.entities,
    );
    let orderDigest: string | undefined;
    if (baseOrderUrl) {
      try {
        const kParam = new URL(baseOrderUrl).searchParams.get("k");
        orderDigest = verifyV3OrderToken(kParam, env)?.orderDigest;
      } catch {
        // ignore URL parse error
      }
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
        orderDigest,
      },
      env,
    );
    const updatedBody = [
      formatCardLinesAsHtml(currentText, "✅ معتمد ومفعّل", baseOrderUrl),
      ``,
      `──────────────`,
      `👮 <b>بواسطة:</b> ${escapeHtml(adminTag)}`,
      `📅 <b>وقت الاعتماد:</b> ${formatUtcDate(nowSec)}`,
      warrantyEndsAt
        ? `🛡 <b>ينتهي الضمان:</b> ${formatUtcDate(warrantyEndsAt)}`
        : `🛡 <b>الضمان:</b> بدون ضمان`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      parse_mode: "HTML",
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

    if (baseOrderUrl) {
      const sep = baseOrderUrl.includes("?") ? "&" : "?";
      const certifiedUrl = `${baseOrderUrl}${sep}cert=${cert}`;
      await callTelegramApi(cfg.botToken, "sendMessage", {
        chat_id: cb.message.chat.id,
        reply_to_message_id: cb.message.message_id,
        text: `🎓 رابط شهادة الاعتماد للعميل (#<code>${escapeHtml(orderId)}</code>):\n${escapeHtml(certifiedUrl)}`,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      });
    }

    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: `تم اعتماد الطلب #${orderId}`,
    });
    void recordStoreOrderDecision("approve", env).catch(() => {});
    return { handled: true, action: "approve" };
  }

  if (action === "replace") {
    const warrantyEndsAt = Number.parseInt(extra ?? "0", 10) || 0;
    const isExpired = warrantyEndsAt > 0 && nowSec > warrantyEndsAt;
    const baseOrderUrl = extractOrderUrlFromMessage(
      currentText,
      cb.message.entities,
    );
    const countMatch = currentText.match(/استبدالات الضمان:\s*(\d+)/);
    const nextCount = (countMatch ? Number.parseInt(countMatch[1], 10) : 0) + 1;
    const strippedText = currentText
      .split("\n")
      .filter((line) => !line.startsWith("🔄"))
      .join("\n");
    const updatedBody = [
      formatCardLinesAsHtml(strippedText, undefined, baseOrderUrl),
      `🔄 <b>استبدالات الضمان:</b> ${nextCount} (آخرها ${formatUtcDate(nowSec)} بواسطة ${escapeHtml(adminTag)})${
        isExpired ? " ⚠️ (بعد انتهاء الضمان)" : ""
      }`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      parse_mode: "HTML",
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
    void recordStoreOrderDecision("replace", env).catch(() => {});
    return { handled: true, action: "replace" };
  }

  if (action === "reject" || action === "ignore" || action === "refund") {
    const isAlreadyApproved = currentText.includes("✅ معتمد ومفعّل");
    const isAlreadyRefunded = currentText.includes("💸 مسترجع");
    if (
      (action === "reject" || action === "ignore") &&
      (isAlreadyApproved || isAlreadyRefunded)
    ) {
      await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "لا يمكن رفض أو تجاهل طلب معتمد مسبقاً.",
        show_alert: true,
      });
      return { handled: true, action: "invalid_transition" };
    }
    if (action === "refund" && isAlreadyRefunded) {
      await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "تم تسجيل الاسترجاع مسبقاً.",
      });
      return { handled: true, action: "already_refunded" };
    }

    const header =
      action === "reject"
        ? "❌ مرفوض"
        : action === "refund"
          ? "💸 مسترجع"
          : "🗑 متجاهل (لم يدفع)";
    const baseOrderUrl = extractOrderUrlFromMessage(
      currentText,
      cb.message.entities,
    );
    const updatedBody = [
      formatCardLinesAsHtml(currentText, header, baseOrderUrl),
      `👮 <b>بواسطة:</b> ${escapeHtml(adminTag)} (${formatUtcDate(nowSec)})`,
    ].join("\n");

    await callTelegramApi(cfg.botToken, "editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: updatedBody,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    await callTelegramApi(cfg.botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: `تم تحديث حالة الطلب #${orderId}`,
    });
    if (action === "reject" || action === "refund") {
      void recordStoreOrderDecision(action, env).catch(() => {});
    }
    return { handled: true, action };
  }

  return { handled: false };
}
