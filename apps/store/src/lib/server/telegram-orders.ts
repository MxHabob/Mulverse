import type { DetectedReceiptFormat } from "./receipt-storage.js";

export type TelegramOrderNotificationParams = {
  appName: string;
  offerName: string;
  offerId: string;
  accountType?: string;
  duration?: string;
  warranty?: string;
  quantity: number;
  totalFormatted: string;
  currency: string;
  walletLabel?: string;
  accountHandle?: string;
  note?: string;
  orderUrl?: string;
  receiptBytes: Uint8Array;
  receiptFormat: DetectedReceiptFormat;
  env?: Record<string, string | undefined>;
};

export type TelegramNotificationResult = {
  sent: boolean;
  reason?: "unconfigured" | "http-error" | "network-error";
};

function escapeTelegramHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildCaption(params: TelegramOrderNotificationParams): string {
  const lines: string[] = [
    "<b>طلب جديد — مولفيرس</b>",
    "────────────────────",
    `• <b>الخدمة:</b> ${escapeTelegramHtml(params.appName)}`,
    `• <b>الباقة:</b> ${escapeTelegramHtml(params.offerName)}`,
    `• <b>معرّف العرض:</b> <code>${escapeTelegramHtml(params.offerId)}</code>`,
  ];

  if (params.accountType) {
    lines.push(`• <b>نوع التفعيل:</b> ${escapeTelegramHtml(params.accountType)}`);
  }
  if (params.duration) {
    lines.push(`• <b>المدة:</b> ${escapeTelegramHtml(params.duration)}`);
  }
  if (params.warranty) {
    lines.push(`• <b>الضمان:</b> ${escapeTelegramHtml(params.warranty)}`);
  }
  lines.push(`• <b>الكمية:</b> ${params.quantity}`);
  lines.push(
    `• <b>الإجمالي:</b> ${escapeTelegramHtml(params.totalFormatted)} (${escapeTelegramHtml(params.currency)})`,
  );
  if (params.walletLabel) {
    lines.push(`• <b>المحفظة:</b> ${escapeTelegramHtml(params.walletLabel)}`);
  }
  if (params.accountHandle?.trim()) {
    lines.push(
      `• <b>حساب التفعيل:</b> <code>${escapeTelegramHtml(params.accountHandle.trim())}</code>`,
    );
  }
  if (params.note?.trim()) {
    lines.push(
      `• <b>ملاحظة:</b> ${escapeTelegramHtml(params.note.trim().slice(0, 180))}`,
    );
  }
  if (params.orderUrl) {
    lines.push("────────────────────");
    if (params.orderUrl.startsWith("https://")) {
      lines.push(
        `<a href="${escapeTelegramHtml(params.orderUrl)}">فتح صفحة تفاصيل الطلب الموثّق</a>`,
      );
    } else {
      lines.push(`رابط الطلب: ${escapeTelegramHtml(params.orderUrl)}`);
    }
  }

  const joined = lines.join("\n");
  // Telegram sendPhoto caption hard limit is 1024 characters
  return joined.length <= 1020 ? joined : `${joined.slice(0, 1017)}...`;
}

export async function sendOrderToTelegram(
  params: TelegramOrderNotificationParams,
): Promise<TelegramNotificationResult> {
  const env = params.env ?? process.env;
  const botToken = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) {
    return { sent: false, reason: "unconfigured" };
  }

  const caption = buildCaption(params);
  const replyMarkup = params.orderUrl?.startsWith("https://")
    ? JSON.stringify({
        inline_keyboard: [
          [
            {
              text: "فتح تفاصيل الطلب الموثّق",
              url: params.orderUrl,
            },
          ],
        ],
      })
    : undefined;

  const buildPayload = (fieldName: "photo" | "document"): FormData => {
    const form = new FormData();
    form.set("chat_id", chatId);
    form.set("parse_mode", "HTML");
    form.set("caption", caption);

    // Copy into a standalone ArrayBuffer so Blob accepts strict DOM BufferSource types
    const bufferCopy = new ArrayBuffer(params.receiptBytes.byteLength);
    new Uint8Array(bufferCopy).set(params.receiptBytes);
    const fileBlob = new Blob([bufferCopy], {
      type: params.receiptFormat.mimeType,
    });
    form.set(fieldName, fileBlob, `receipt.${params.receiptFormat.extension}`);
    if (replyMarkup) {
      form.set("reply_markup", replyMarkup);
    }
    return form;
  };

  try {
    const photoResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendPhoto`,
      {
        method: "POST",
        body: buildPayload("photo"),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (photoResponse.ok) {
      return { sent: true };
    }

    // Automatic fallback to sendDocument for exotic dimensions or AVIF images rejected by sendPhoto
    const docResponse = await fetch(
      `https://api.telegram.org/bot${botToken}/sendDocument`,
      {
        method: "POST",
        body: buildPayload("document"),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (docResponse.ok) {
      return { sent: true };
    }
    return { sent: false, reason: "http-error" };
  } catch {
    return { sent: false, reason: "network-error" };
  }
}
