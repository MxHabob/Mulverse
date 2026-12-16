<script lang="ts">
import { onMount } from "svelte";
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
  download_url?: string;
  sha256?: string;
}

const mulverseApiUrl =
  (import.meta.env.VITE_MULVERSE_API_URL as string | undefined)?.replace(
    /\/+$/,
    "",
  ) || "https://api.mulverse.com";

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
      const res = await fetch(
        `${mulverseApiUrl}/api/v1/public/updates/check?application=${encodeURIComponent(applicationKey)}&platform=${t.platform}&architecture=${t.arch}`,
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        version?: string;
        download_url?: string;
        sha256?: string;
      };
      if (!data.download_url) return null;
      return {
        label: t.label,
        platform: t.platform,
        architecture: t.arch,
        version: data.version,
        download_url: data.download_url,
        sha256: data.sha256,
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
  <div class="mt-6 space-y-3 border-t border-white/10 pt-5">
    <p class="text-xs font-medium uppercase tracking-wider opacity-70">
      {m.available_platforms()}
    </p>
    <div class="grid gap-2.5 sm:grid-cols-2">
      {#each downloads as item (`${item.platform}-${item.architecture}`)}
        <a
          href={item.download_url}
          target="_blank"
          rel="noopener noreferrer"
          class="flex flex-col gap-1 rounded-md border border-white/15 bg-white/5 px-3.5 py-2.5 text-start transition-colors hover:bg-white/10"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold">{item.label}</span>
            {#if item.version}
              <span class="font-mono text-[11px] opacity-75">v{item.version}</span>
            {/if}
          </div>
          {#if item.sha256}
            <span class="truncate font-mono text-[10px] opacity-60" title={item.sha256}>
              SHA256: {item.sha256.slice(0, 14)}...
            </span>
          {/if}
        </a>
      {/each}
    </div>
  </div>
{/if}
