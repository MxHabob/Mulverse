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
    { platform: "windows", arch: "x86_64", label: "Windows (x64)" },
    { platform: "macos", arch: "aarch64", label: "macOS (Apple Silicon)" },
    { platform: "linux", arch: "x86_64", label: "Linux (x64)" },
    { platform: "android", arch: "aarch64", label: "Android (APK)" },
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

  const list: PlatformDownload[] = [];
  for (const r of results) {
    if (r.status === "fulfilled" && r.value) {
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
      {m.available_platforms()}
    </p>
    <div class="downloads-grid">
      {#each downloads as item (`${item.platform}-${item.architecture}`)}
        <a
          href={item.download_url}
          target="_blank"
          rel="noopener noreferrer"
          class="download-item"
        >
          <div class="download-item-top">
            <span class="download-label">{item.label}</span>
            {#if item.version}
              <span class="download-version">v{item.version}</span>
            {/if}
          </div>
          {#if item.sha256}
            <span class="download-sha" title={item.sha256}>
              SHA256: {item.sha256.slice(0, 14)}...
            </span>
          {/if}
        </a>
      {/each}
    </div>
  </div>
{/if}

<style>
  .downloads-box {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    min-width: min(22rem, 84vw);
    padding-top: 1.25rem;
    border-top: 1px solid color-mix(in srgb, var(--project-ink, currentColor) 14%, transparent);
  }

  .downloads-heading {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--project-accent, currentColor);
  }

  .downloads-grid {
    display: grid;
    gap: 0.65rem;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  }

  .download-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.75rem 0.95rem;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--project-ink, currentColor) 14%, transparent);
    background: color-mix(in srgb, var(--project-ink, currentColor) 4%, transparent);
    color: var(--project-ink, inherit);
    text-decoration: none;
    transition: background-color 0.2s ease, border-color 0.2s ease;
  }

  .download-item:hover {
    background: color-mix(in srgb, var(--project-ink, currentColor) 8%, transparent);
    border-color: color-mix(in srgb, var(--project-accent, currentColor) 45%, transparent);
  }

  .download-item-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .download-label {
    font-size: 0.82rem;
    font-weight: var(--font-weight-medium);
  }

  .download-version {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    opacity: 0.75;
  }

  .download-sha {
    font-family: var(--font-mono);
    font-size: 0.66rem;
    opacity: 0.6;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
