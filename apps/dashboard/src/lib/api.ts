import { client } from "@mulverse/sdk";

const apiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "https://api.mulverse.com"
).replace(/\/+$/, "");

// Configure the SDK base URL and default options
client.setConfig({
  baseUrl: apiBaseUrl,
});

/**
 * Safely extracts a user-readable error message string from any API response or caught error.
 * Avoids exposing API error envelopes directly to the UI.
 */
export function extractErrorMessage(
  err: unknown,
  fallback = "An unexpected error occurred. Please try again.",
): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;

  if (typeof err === "object") {
    const record = err as Record<string, unknown>;

    // Case 1: Standard Mulverse error envelope `{ error: { code: string, message: string } }` or `{ error: string }`
    if (record.error) {
      if (typeof record.error === "string" && record.error.trim()) {
        return record.error;
      }
      if (typeof record.error === "object" && record.error !== null) {
        const nested = record.error as Record<string, unknown>;
        if (typeof nested.message === "string" && nested.message.trim()) {
          return nested.message;
        }
        if (typeof nested.code === "string" && nested.code.trim()) {
          return nested.code;
        }
      }
    }

    // Case 2: Direct message or detail properties
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.detail === "string" && record.detail.trim()) {
      return record.detail;
    }
    if (typeof record.code === "string" && record.code.trim()) {
      return record.code;
    }
  }

  return fallback;
}

export async function platformAdminRequest<T>(
  path: string,
  token: string | null,
  init: RequestInit = {},
): Promise<T> {
  if (!token) {
    throw new Error("Sign in to manage company teams.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(`${apiBaseUrl}/api/v1/admin${path}`, {
    ...init,
    headers,
  });
  const body = await response.text();
  let payload: unknown;
  if (body) {
    try {
      payload = JSON.parse(body);
    } catch {
      throw new Error(
        `Platform API returned an invalid response (${response.status}).`,
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(payload, `Request failed (${response.status}).`),
    );
  }
  if (payload === undefined) {
    throw new Error("Platform API returned an empty response.");
  }
  return payload as T;
}

export async function uploadReleaseArtifact<T>(
  releaseId: string,
  token: string | null,
  artifact: {
    component: "desktop" | "mobile" | "web" | "api" | "cli";
    format: string;
    platform: string;
    architecture: string;
    file_name: string;
    storage_path: string;
    checksum_sha256: string;
    file_size_bytes: number;
    signature: string | null;
  },
): Promise<T> {
  return platformAdminRequest<T>(
    `/releases/${encodeURIComponent(releaseId)}/artifacts`,
    token,
    {
      method: "POST",
      body: JSON.stringify(artifact),
    },
  );
}

export { client };
