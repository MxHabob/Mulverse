const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

export type DetectedReceiptFormat = {
  mimeType: "image/png" | "image/jpeg" | "image/webp" | "image/avif";
  extension: "png" | "jpg" | "webp" | "avif";
};

/**
 * Validates receipt image bytes purely in memory using file magic headers
 * (never writes to disk or cloud storage).
 */
export function detectReceiptImageFormat(
  bytes: Uint8Array,
): DetectedReceiptFormat | null {
  if (bytes.byteLength < 12 || bytes.byteLength > MAX_RECEIPT_BYTES) {
    return null;
  }

  // PNG: 89 50 4E 47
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
