import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { getOrderSigningSecret } from "./order-signing.js";

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
const LOCAL_RECEIPT_FILE_RE = /^[a-z0-9_-]{8,96}\.(png|jpg|webp|avif)$/i;

export type DetectedReceiptFormat = {
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/avif";
  extension: "png" | "jpg" | "webp" | "avif";
};

export type StoredReceiptResult = {
  storage: "vercel-blob" | "local" | "none";
  receiptRef?: string;
  displayUrl?: string;
};

export function detectReceiptImageFormat(
  bytes: Uint8Array,
): DetectedReceiptFormat | null {
  if (bytes.byteLength < 12 || bytes.byteLength > MAX_RECEIPT_BYTES) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { mimeType: "image/png", extension: "png" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: "image/webp", extension: "webp" };
  }

  // AVIF / ISO-BMFF: ....ftyp(avif|avis|mif1)
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = Buffer.from(bytes.subarray(8, 12)).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return { mimeType: "image/avif", extension: "avif" };
    }
  }

  return null;
}

function getLocalReceiptsDir(): string {
  return path.resolve(process.cwd(), ".local-receipts");
}

function sanitizeSlugSegment(slug: string): string {
  const clean = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return clean || "order";
}

export function signLocalReceiptFilename(
  filename: string,
  env: Record<string, string | undefined> = process.env,
): string {
  return createHmac("sha256", getOrderSigningSecret(env))
    .update(`local-receipt|${filename}`)
    .digest("base64url")
    .slice(0, 18);
}

export function verifyLocalReceiptSignature(
  filename: string,
  signature: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!LOCAL_RECEIPT_FILE_RE.test(filename) || !signature) return false;
  const expected = signLocalReceiptFilename(filename, env);
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function isTrustedVercelBlobUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

export function resolveReceiptDisplayUrl(
  receiptRef: string | undefined,
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  if (!receiptRef) return undefined;
  const trimmed = receiptRef.trim();
  if (!trimmed) return undefined;

  if (isTrustedVercelBlobUrl(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("local:")) {
    const filename = trimmed.slice("local:".length);
    if (!LOCAL_RECEIPT_FILE_RE.test(filename)) return undefined;
    const sig = signLocalReceiptFilename(filename, env);
    return `/api/receipts/${encodeURIComponent(filename)}?s=${sig}`;
  }

  return undefined;
}

export async function storeReceiptImage(params: {
  bytes: Uint8Array;
  format: DetectedReceiptFormat;
  appSlug: string;
  env?: Record<string, string | undefined>;
}): Promise<StoredReceiptResult> {
  const { bytes, format, appSlug, env = process.env } = params;
  const blobToken = env.BLOB_READ_WRITE_TOKEN?.trim();
  const safeSlug = sanitizeSlugSegment(appSlug);
  const stamp = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex");
  const filename = `${safeSlug}-${stamp}-${rand}.${format.extension}`;

  // 1. Production / configured Vercel Blob storage
  if (blobToken) {
    const now = new Date();
    const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const pathname = `receipts/${ym}/${filename}`;
    const uploaded = await put(pathname, Buffer.from(bytes), {
      access: "public",
      token: blobToken,
      contentType: format.mimeType,
      addRandomSuffix: true,
    });
    return {
      storage: "vercel-blob",
      receiptRef: uploaded.url,
      displayUrl: uploaded.url,
    };
  }

  // 2. Local dev / LAN preview fallback (never runs on read-only Vercel serverless)
  if (env.VERCEL !== "1" && !env.VERCEL_ENV) {
    try {
      const dir = getLocalReceiptsDir();
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, filename), bytes);
      const receiptRef = `local:${filename}`;
      return {
        storage: "local",
        receiptRef,
        displayUrl: resolveReceiptDisplayUrl(receiptRef, env),
      };
    } catch {
      return { storage: "none" };
    }
  }

  return { storage: "none" };
}

export async function readLocalReceiptFile(params: {
  filename: string;
  signature: string;
  env?: Record<string, string | undefined>;
}): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  const { filename, signature, env = process.env } = params;
  if (!verifyLocalReceiptSignature(filename, signature, env)) {
    return null;
  }

  const filePath = path.join(getLocalReceiptsDir(), filename);
  try {
    const buf = await fs.readFile(filePath);
    const detected = detectReceiptImageFormat(buf);
    if (!detected) return null;
    return { bytes: buf, mimeType: detected.mimeType };
  } catch {
    return null;
  }
}
