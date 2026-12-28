#!/usr/bin/env bun
import { createHash, createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

type SeedAsset = {
  key: string;
  contentType: string;
  localPath?: string;
  remoteUrl?: string;
};

const ASSETS: SeedAsset[] = [
  {
    key: "media/authen-dashboard.png",
    contentType: "image/png",
    localPath:
      "packages/content/src/projects/assets/projects/authen/dashboard.png",
  },
  {
    key: "media/authen-cover.png",
    contentType: "image/png",
    localPath: "packages/content/src/projects/assets/projects/authen/cover.png",
  },
  {
    key: "media/authen-neural-network.jpg",
    contentType: "image/jpeg",
    localPath:
      "packages/content/src/projects/assets/projects/authen/neural-network.jpg",
  },
  {
    key: "media/leap-riyadh.jpg",
    contentType: "image/jpeg",
    remoteUrl:
      "https://upload.wikimedia.org/wikipedia/commons/a/a3/LEAP_2025_-_Global_tech_event_in_Riyadh.jpg",
  },
];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function sha256Hex(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: Uint8Array | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

async function uploadToR2(
  asset: SeedAsset,
  bytes: Uint8Array,
  cfg: {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucket: string;
    endpoint: string;
    publicUrl: string;
  },
): Promise<string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const hostUrl = new URL(cfg.endpoint);
  const canonicalUri = `/${cfg.bucket}/${asset.key}`;
  const payloadHash = sha256Hex(bytes);

  const canonicalHeaders =
    `content-type:${asset.contentType}\n` +
    `host:${hostUrl.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const targetUrl = `${cfg.endpoint.replace(/\/+$/, "")}${canonicalUri}`;
  const res = await fetch(targetUrl, {
    method: "PUT",
    headers: {
      "Content-Type": asset.contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: bytes,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `R2 upload failed (${res.status}) for ${asset.key}: ${errText}`,
    );
  }

  return `${cfg.publicUrl.replace(/\/+$/, "")}/${asset.key}`;
}

async function main(): Promise<void> {
  const accountId = requireEnv("R2_ACCOUNT_ID");
  const accessKeyId = requireEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = requireEnv("R2_SECRET_ACCESS_KEY");
  const bucket = requireEnv("R2_BUCKET");
  const publicUrl = requireEnv("R2_PUBLIC_URL");
  const endpoint =
    process.env.R2_ENDPOINT?.trim() ||
    `https://${accountId}.r2.cloudflarestorage.com`;

  for (const asset of ASSETS) {
    let bytes: Uint8Array;
    if (asset.localPath) {
      bytes = await readFile(resolve(process.cwd(), asset.localPath));
    } else if (asset.remoteUrl) {
      const res = await fetch(asset.remoteUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch ${asset.remoteUrl}: ${res.status}`);
      }
      bytes = new Uint8Array(await res.arrayBuffer());
    } else {
      throw new Error(`Asset ${asset.key} has neither localPath nor remoteUrl`);
    }

    const uploadedUrl = await uploadToR2(asset, bytes, {
      accountId,
      accessKeyId,
      secretAccessKey,
      bucket,
      endpoint,
      publicUrl,
    });
    console.log(`Uploaded: ${uploadedUrl}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
