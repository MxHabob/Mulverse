<script lang="ts">
import type { PlatformDownload } from "#lib/api/platform.js";
import { m } from "#lib/paraglide/messages.js";

let {
  downloads = [],
}: {
  downloads: PlatformDownload[];
} = $props();
</script>

{#if downloads.length > 0}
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
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.25rem), 1fr));
    gap: 0.55rem;
    width: 100%;
  }

  .download-item {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-width: 0;
    height: 2.5rem;
    gap: 0.5rem;
    padding: 0 0.9rem;
    border-radius: var(--radius-control);
    border: 0;
    background-color: var(--project-accent, var(--brand-primary));
    color: #ffffff;
    white-space: nowrap;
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
