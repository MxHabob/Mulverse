import type { QueryClient } from "@tanstack/svelte-query";
import {
  getActivePublicKey,
  updateCurrentUser,
  type PublicKeyResponse,
  type UpdateUserRequest,
  type User,
} from "@mulverse/sdk";
import { extractErrorMessage } from "./api.js";

export const platformQueryKeys = {
  all: ["commerce-platform"] as const,
};

async function unwrap<T>(
  promise: Promise<{ data?: T; error?: unknown }>,
  fallback: string,
): Promise<T> {
  const { data, error } = await promise;
  if (error !== undefined || data === undefined) {
    throw new Error(extractErrorMessage(error, fallback));
  }
  return data;
}

async function checkPlatformConnection(): Promise<PublicKeyResponse> {
  return unwrap<PublicKeyResponse>(
    getActivePublicKey({}),
    "Could not connect to the platform.",
  );
}

export function platformConnectionMutationOptions() {
  return { mutationFn: checkPlatformConnection };
}

export function updateCurrentUserMutationOptions(queryClient: QueryClient) {
  return {
    mutationFn: (input: UpdateUserRequest) =>
      unwrap<User>(
        updateCurrentUser({ body: input }),
        "Could not update profile.",
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: platformQueryKeys.all }),
  };
}
