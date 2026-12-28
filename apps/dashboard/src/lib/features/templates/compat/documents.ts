import {
  adminDeleteMediaAsset,
  adminListMediaAssets,
  type MediaAsset,
} from "@mulverse/sdk";
import {
  createMutation,
  createQuery,
  useQueryClient,
} from "@tanstack/svelte-query";
import { uploadMediaToR2 } from "#lib/storage/r2-upload.js";
import { extractErrorMessage } from "./api.ts";

export type LocalDocumentAsset = MediaAsset & {
  name: string;
  file_name: string;
  data_url: string;
  extension?: string;
  category?: string;
};

function toAssetView(asset: MediaAsset): LocalDocumentAsset {
  const name = asset.title_ar || asset.title_en || "Asset";
  const ext = asset.mime_type.split("/").pop()?.toLowerCase() ?? "png";
  return {
    ...asset,
    name,
    file_name: name,
    data_url: asset.url,
    extension: ext,
    category: asset.kind,
  };
}

export function resolveDocumentUrl(
  idOrUrl?: string | null,
  _fallbackId?: string,
): string {
  return idOrUrl ?? "";
}

export function getDocumentSource(
  doc: { id?: string; url?: string; data_url?: string },
  _id?: string,
): string {
  return doc.url ?? doc.data_url ?? doc.id ?? "";
}

export function useDocuments(_filter?: unknown) {
  const query = createQuery(() => ({
    queryKey: ["mulverse-editor-assets"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await adminListMediaAssets();
      if (res.error) {
        throw new Error(
          extractErrorMessage(res.error, "Failed to load assets"),
        );
      }
      const items = (res.data ?? []).map(toAssetView);
      return {
        pages: [{ items, data: items }],
      };
    },
  }));
  return Object.assign(query, {
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: () => Promise.resolve(),
  });
}

export function useUploadFile() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: async (
      input: File | { file: File; [key: string]: unknown },
    ) => {
      const file = input instanceof File ? input : input.file;
      const asset = await uploadMediaToR2(file, "studio");
      return toAssetView(asset);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["mulverse-editor-assets"] });
      qc.invalidateQueries({ queryKey: ["dashboard", "media-assets"] });
    },
  }));
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return createMutation(() => ({
    mutationFn: async (id: string) => {
      const res = await adminDeleteMediaAsset({ path: { id } });
      if (res.error) {
        throw new Error(
          extractErrorMessage(res.error, "Failed to delete asset"),
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["mulverse-editor-assets"] });
    },
  }));
}
