<script lang="ts">
import { client, publicCheckUpdates } from "@mulverse/sdk";
import { m } from "#lib/paraglide/messages.js";

let {
  applicationKey,
}: {
  applicationKey: string;
} = $props();

interface PlatformDownload {
  label: string;
  platform: string;
  architecture: string;
  version?: string;
  download_url: string;
  sha256?: string;
}

const mulverseApiUrl =
  (import.meta.env.VITE_MULVERSE_API_URL as string | undefined)?.replace(
    /\/+$/,
    "",
  ) || "https://api.mulverse.com";

client.setConfig({
  baseUrl: mulverseApiUrl,
});

let downloads = $state<PlatformDownload[]>([]);
let isLoading = $state(true);

async function loadDownloads() {
  isLoading = true;
  const targets = [
    { platform: "windows", arch: "x86_64", label: "Windows" },
    { platform: "macos", arch: "aarch64", label: "macOS" },
    { platform: "linux", arch: "x86_64", label: "Linux" },
    { platform: "android", arch: "universal", label: "Android (APK)" },
    { platform: "android", arch: "aarch64", label: "Android (APK)" },
    { platform: "android", arch: "arm64-v8a", label: "Android (APK)" },
  ];

  const results = await Promise.allSettled(
    targets.map(async (t) => {
      const { data, error } = await publicCheckUpdates({
        client,
        query: {
          application_key: applicationKey,
          channel: "stable",
          current_version: "0.0.0",
          platform: t.platform,
          architecture: t.arch,
        },
      });
      if (error || !data?.artifact?.download_url) return null;
      return {
        label: t.label,
        platform: t.platform,
        architecture: t.arch,
        version: data.latest_version ?? undefined,
        download_url: data.artifact.download_url,
        sha256: data.artifact.checksum_sha256 ?? undefined,
      } satisfies PlatformDownload;
    }),
  );

  const seenPlatforms = new Set<string>();
  const list: PlatformDownload[] = [];
  for (const r of results) {
    if (r.status === "fulfilled" && r.value) {
      if (seenPlatforms.has(r.value.platform)) continue;
      seenPlatforms.add(r.value.platform);
      list.push(r.value);
    }
  }
  downloads = list;
  isLoading = false;
}

$effect(() => {
  void applicationKey;
  void loadDownloads();
});
</script>

{#if !isLoading && downloads.length > 0}
  <div class="downloads-box">
    <p class="downloads-heading">
      {m.downloads_cta_heading()}
    </p>
    <div class="downloads-grid">
      {#each downloads as item (`${item.platform}-${item.architecture}`)}
        <a
          href={item.download_url}
          target="_blank"
          rel="noopener noreferrer"
          class="download-item"
          title={item.sha256 ? `SHA256: ${item.sha256}` : item.label}
        >
          <span class="download-meta">
            <span class="download-label">{item.label}</span>
            {#if item.version}
              <span class="download-version">v{item.version}</span>
            {/if}
          </span>
          <span class="download-icon" aria-hidden="true">↓</span>
        </a>
      {/each}
    </div>
  </div>
{/if}

<style>
  .downloads-box {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding-top: 1.1rem;
    border-top: 1px solid color-mix(in srgb, var(--project-ink, currentColor) 14%, transparent);
  }

  .downloads-heading {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--project-accent, var(--brand-primary));
  }

  .downloads-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
  }

  .download-item {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: clamp(2.4rem, 2.7vw, 3rem);
    min-height: 2.4rem;
    gap: 0.55rem;
    padding: 0 clamp(1.1rem, 1.4vw, 1.65rem);
    border-radius: var(--radius-control);
    border: 0;
    background-color: var(--project-accent, var(--brand-primary));
    color: #ffffff;
    text-decoration: none;
    box-shadow:
      0 0.32vw 0.52vw rgb(0 0 0 / 6%),
      0 0.12vw 0.22vw rgb(0 0 0 / 4%);
    transition:
      background-color 0.2s ease,
      transform 0.2s ease,
      opacity 0.2s ease;
  }

  .download-item:hover,
  .download-item:focus-visible {
    background-color: color-mix(in srgb, var(--project-accent, var(--brand-primary)) 84%, #000000);
    color: #ffffff;
    transform: translateY(-1px);
  }

  .download-item:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 3px;
  }

  .download-icon {
    font-size: 0.9rem;
    line-height: 1;
    opacity: 0.9;
  }

  .download-meta {
    display: inline-flex;
    align-items: baseline;
    gap: 0.45rem;
  }

  .download-label {
    font-size: 0.84rem;
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.01em;
  }

  .download-version {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    opacity: 0.82;
  }
</style>
