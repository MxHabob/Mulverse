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
	<link rel="icon" type="image/svg+xml" href="/brand/mulverse-favicon.svg" sizes="any" />
	<link rel="icon" type="image/png" href="/portfolio/favicon-96x96.png" sizes="96x96" />
	<link rel="icon" type="image/png" href="/portfolio/favicon-48x48.png" sizes="48x48" />
	<link rel="icon" type="image/x-icon" href="/portfolio/favicon.ico" sizes="32x32" />
	<link rel="apple-touch-icon" href="/portfolio/apple-touch-icon.png" />
	<link rel="mask-icon" href="/portfolio/safari-pinned-tab.svg" color="#050507" />
	<link rel="manifest" href="/portfolio/site.webmanifest" />
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
