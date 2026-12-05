<script lang="ts">
  import { findBrandAsset } from '@mulverse/catalog';

  type Props = {
    slug?: string | null;
    label: string;
    size?: 'sm' | 'md' | 'lg';
    darkTheme?: boolean;
  };

  let { slug = null, label, size = 'md', darkTheme = false }: Props = $props();

  const monochromeSlugs = new Set([
    'apple',
    'apple-tv',
    'api-gpt',
    'autodesk',
    'capcut',
    'chatgpt',
    'chatgpt-plus',
    'codex-astra-api',
    'cursor',
    'elevenlabs',
    'genspark',
    'grok',
    'manus',
    'notion',
    'openai',
    'openart',
    'railway',
    'runway',
    'wispr-flow',
    'grok-api',
    'cursor-api',
    'openrouter',
    'resend',
    'framer',
    'mobbin',
    'elevenreader',
    'readwise',
    'github-education',
    'codex-api',
    'starzplay',
    'github',
    'render',
    'posthog',
    'sentry',
    'vercel',
    'photoroom',
    'midjourney',
    'windsurf',
    'steam',
    'roblox',
    'ea-play',
    'max-hbo',
    'x-premium',
  ]);

  const asset = $derived(slug ? findBrandAsset(slug) : undefined);
  const svgHtml = $derived.by(() => {
    const raw = asset?.logoSvg ?? '';
    if (!raw || !darkTheme || !asset) return raw;
    if (monochromeSlugs.has(asset.slug)) {
      return raw.replace(/\bfill=(["'])(#000|#000000|#111216)\1/gi, 'fill=$1#F4F4F5$1');
    }
    return raw;
  });

  const colorStyle = $derived.by(() => {
    if (!asset) return '';
    if (monochromeSlugs.has(asset.slug)) {
      return `color: ${darkTheme ? '#F4F4F5' : '#111216'};`;
    }
    return asset.brand?.foreground ? `color: ${asset.brand.foreground};` : '';
  });

  const dimensions = $derived(
    size === 'sm' ? 'size-7 rounded-md text-[10px]' : size === 'lg' ? 'size-11 rounded-xl text-sm' : 'size-9 rounded-lg text-xs',
  );
  const svgBox = $derived(size === 'sm' ? 'size-4' : size === 'lg' ? 'size-6' : 'size-5');
</script>

<div
  class={`grid shrink-0 place-items-center overflow-hidden border border-border/70 bg-muted/40 font-semibold text-foreground ${dimensions}`}
  style={colorStyle}
  title={label}
>
  {#if svgHtml}
    <span class={`inline-flex items-center justify-center [&>svg]:size-full ${svgBox}`}>
      {@html svgHtml}
    </span>
  {:else}
    <span>{label.slice(0, 2).toUpperCase()}</span>
  {/if}
</div>
