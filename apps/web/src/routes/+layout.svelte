<script lang="ts">
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import ApplicationShell from "#lib/components/layout/application-shell.svelte";
import "../app.css";
import type { LayoutProps } from "./$types";

let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/brand/mulverse-logo.png" />
	<link rel="apple-touch-icon" href="/brand/mulverse-logo.png" />
	<link rel="manifest" href="/portfolio/site.webmanifest" />
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
