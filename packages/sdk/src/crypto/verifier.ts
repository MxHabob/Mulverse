import type { SignedEntitlement } from "../types";

export interface VerificationResult {
  valid: boolean;
  reason?: string;
  payload?: SignedEntitlement["payload"];
}

export class OfflineLicenseVerifier {
  /**
   * Convert base64 string to Uint8Array.
   */
  private static base64ToBytes(base64: string): Uint8Array {
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(base64, "base64"));
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Verify an Ed25519 signed entitlement document offline.
   *
   * @param document The signed entitlement document returned from Mulverse Platform.
   * @param publicKeyBase64 The base64-encoded Ed25519 public key corresponding to document.kid.
   */
  public static async verify(
    document: SignedEntitlement,
    publicKeyBase64: string
  ): Promise<VerificationResult> {
    try {
      if (!document || !document.sig || !document.payload) {
        return { valid: false, reason: "Invalid document structure" };
      }

      if (document.v !== 1) {
        return { valid: false, reason: `Unsupported document version: ${document.v}` };
      }

      if (document.alg !== "Ed25519") {
        return { valid: false, reason: `Unsupported algorithm: ${document.alg}` };
      }

      // 1. Verify Expiration if specified
      if (document.payload.valid_until) {
        const expiresAt = new Date(document.payload.valid_until).getTime();
        const now = Date.now();
        if (now > expiresAt) {
          return { valid: false, reason: "License has expired" };
        }
      }

      // 2. Verify Valid From
      if (document.payload.valid_from) {
        const validFrom = new Date(document.payload.valid_from).getTime();
        const now = Date.now();
        if (now < validFrom) {
          return { valid: false, reason: "License is not yet valid" };
        }
      }

      // 3. Cryptographic Signature Verification
      const publicKeyBytes = this.base64ToBytes(publicKeyBase64);
      const signatureBytes = this.base64ToBytes(document.sig);
      const payloadString = JSON.stringify(document.payload);
      const payloadBytes = new TextEncoder().encode(payloadString);

      // WebCrypto verification
      if (typeof crypto !== "undefined" && crypto.subtle) {
        const cryptoKey = await crypto.subtle.importKey(
          "raw",
          publicKeyBytes,
          { name: "Ed25519", namedCurve: "Ed25519" },
          false,
          ["verify"]
        );

        const isValid = await crypto.subtle.verify(
          "Ed25519",
          cryptoKey,
          signatureBytes,
          payloadBytes
        );

        if (!isValid) {
          return { valid: false, reason: "Cryptographic signature mismatch" };
        }

        return { valid: true, payload: document.payload };
      }

      return { valid: false, reason: "WebCrypto subtle is not available in runtime" };
    } catch (err: unknown) {
      return {
        valid: false,
        reason: `Verification error: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }
}
