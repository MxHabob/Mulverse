<script lang="ts">
import { client, publicCheckUpdates } from "@mulverse/sdk";
import { m } from "#lib/paraglide/messages.js";

let {
  applicationKey,
  appLogo,
  appTitle,
}: {
  applicationKey: string;
  appLogo?: string;
  appTitle?: string;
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
    <div class="downloads-header">
      {#if appLogo}
        <span class="downloads-brand-badge" aria-hidden="true">
          <img src={appLogo} alt={appTitle ?? applicationKey} width="18" height="18" />
        </span>
      {/if}
      <p class="downloads-heading">
        {m.downloads_cta_heading()}
      </p>
    </div>
    <div class="downloads-grid">
      {#each downloads as item (`${item.platform}-${item.architecture}`)}
        <a
          href={item.download_url}
          target="_blank"
          rel="noopener noreferrer"
          class="download-item"
          title={item.sha256 ? `SHA256: ${item.sha256}` : item.label}
        >
          {#if appLogo}
            <span class="download-app-mark" aria-hidden="true">
              <img src={appLogo} alt="" width="16" height="16" />
            </span>
          {/if}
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
    gap: 0.8rem;
    padding-top: 1.1rem;
    border-top: 1px solid color-mix(in srgb, var(--project-ink, currentColor) 14%, transparent);
  }

  .downloads-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .downloads-brand-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.55rem;
    height: 1.55rem;
    border-radius: 0.45rem;
    background: color-mix(in srgb, var(--project-accent, var(--primary)) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--project-accent, var(--primary)) 28%, transparent);
    flex-shrink: 0;
  }

  .downloads-brand-badge img {
    width: 1rem;
    height: 1rem;
    object-fit: contain;
  }

  .downloads-heading {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--primary);
  }

  .downloads-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.65rem;
  }

  .download-item {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.55rem 0.95rem;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--project-accent, var(--primary)) 35%, var(--primary));
    background: var(--primary);
    color: var(--primary-foreground, #ffffff);
    text-decoration: none;
    box-shadow: 0 6px 18px -10px color-mix(in srgb, var(--primary) 75%, transparent);
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      transform 0.2s ease,
      box-shadow 0.2s ease;
  }

  .download-item:hover {
    background: color-mix(in srgb, var(--primary) 86%, var(--project-accent, #ffffff));
    border-color: var(--project-accent, var(--primary));
    color: var(--primary-foreground, #ffffff);
    transform: translateY(-2px);
    box-shadow: 0 10px 24px -10px color-mix(in srgb, var(--primary) 85%, transparent);
  }

  .download-app-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.45rem;
    height: 1.45rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.95);
    padding: 2px;
    flex-shrink: 0;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--project-accent, var(--primary)) 25%, transparent);
  }

  .download-app-mark img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .download-icon {
    font-size: 0.95rem;
    line-height: 1;
    opacity: 0.9;
  }

  .download-meta {
    display: inline-flex;
    align-items: baseline;
    gap: 0.4rem;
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
