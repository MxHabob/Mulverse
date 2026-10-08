import { client } from '@mulverse/sdk';

// Configure the SDK base URL and default options
client.setConfig({
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'https://api.mulverse.com',
});

/**
 * Safely extracts a user-readable error message string from any API response or caught error.
 * Prevents React Error #31 (attempting to render an object in JSX children).
 */
export function extractErrorMessage(
  err: unknown,
  fallback = 'An unexpected error occurred. Please try again.'
): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;

  if (typeof err === 'object') {
    const record = err as Record<string, unknown>;

    // Case 1: Standard Mulverse error envelope `{ error: { code: string, message: string } }` or `{ error: string }`
    if (record.error) {
      if (typeof record.error === 'string' && record.error.trim()) {
        return record.error;
      }
      if (typeof record.error === 'object' && record.error !== null) {
        const nested = record.error as Record<string, unknown>;
        if (typeof nested.message === 'string' && nested.message.trim()) {
          return nested.message;
        }
        if (typeof nested.code === 'string' && nested.code.trim()) {
          return nested.code;
        }
      }
    }

    // Case 2: Direct message or detail properties
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
    if (typeof record.detail === 'string' && record.detail.trim()) {
      return record.detail;
    }
    if (typeof record.code === 'string' && record.code.trim()) {
      return record.code;
    }
  }

  return fallback;
}

export { client };
