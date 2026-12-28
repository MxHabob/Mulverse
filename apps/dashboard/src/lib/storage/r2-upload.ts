import {
  adminCreateMediaAsset,
  adminPresignMediaUpload,
  type MediaAsset,
} from "@mulverse/sdk";

/**
 * Uploads a file directly to Cloudflare R2 using a backend-signed presigned PUT URL,
 * then registers the asset metadata in PostgreSQL via @mulverse/sdk.
 */
export async function uploadMediaToR2(
  file: File,
  folder = "editorial",
): Promise<MediaAsset> {
  const contentType = file.type || "application/octet-stream";
  const presignRes = await adminPresignMediaUpload({
    body: {
      file_name: file.name,
      content_type: contentType,
      folder,
    },
  });

  if (presignRes.error || !presignRes.data) {
    throw new Error("Could not obtain R2 presigned upload URL");
  }

  const { upload_url, public_url, object_key } = presignRes.data;
  const uploadResponse = await fetch(upload_url, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
    },
    body: file,
  });

  if (!uploadResponse.ok) {
    throw new Error(`R2 upload failed with status ${uploadResponse.status}`);
  }

  const assetUrl = public_url || object_key;
  const isImage = contentType.startsWith("image/");
  const createRes = await adminCreateMediaAsset({
    body: {
      title_ar: file.name,
      title_en: file.name,
      kind: isImage ? "image" : "document",
      mime_type: contentType,
      url: assetUrl,
      thumbnail_url: isImage ? assetUrl : null,
      file_size_bytes: file.size,
      is_press_asset: false,
    },
  });

  if (createRes.error || !createRes.data) {
    throw new Error("Uploaded to R2, but failed to register media asset");
  }

  return createRes.data;
}
