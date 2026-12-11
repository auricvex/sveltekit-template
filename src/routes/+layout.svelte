<script lang="ts">
	import './layout.css';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { spectroNavigation } from '@auricvex/spectro/sveltekit/client';
	import { ModeWatcher, userPrefersMode } from 'mode-watcher';
	import { Toaster } from 'svelte-sonner';
	import AppSidebar from '#lib/components/shell/app-sidebar.svelte';
	import TopBar from '#lib/components/shell/top-bar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Exact SvelteKit route patterns (e.g. /items/[id]) for browser
	// navigation events and fetch spans, instead of normalized
	// concrete paths. Optional upstream and idempotent across
	// layout remounts/HMR; without it spectro falls back to
	// normalized paths and nothing else changes.
	spectroNavigation(beforeNavigate, afterNavigate);

	// Browser-chrome colors matching the neutral background tokens;
	// ModeWatcher rewrites the meta to the resolved mode.
	const themeColors = { light: '#ffffff', dark: '#0a0a0a' };
</script>

<svelte:head>
	<title>sveltekit-template</title>
	<meta name="description" content="An opinionated SvelteKit dashboard template." />
</svelte:head>

<ModeWatcher {themeColors} />

<Sidebar.Provider style="--sidebar-width: 16rem; --sidebar-width-icon: 3.5rem">
	<AppSidebar />
	<Sidebar.Inset class="min-w-0 bg-background">
		<TopBar />
		{#if data.apiMode === 'stub'}
			<div
				role="status"
				class="border-b border-yellow-600/30 bg-yellow-500/15 px-4 py-2 text-sm text-yellow-900 md:px-6 dark:text-yellow-200"
			>
				Stub data mode: no backend is configured, so example data is served in-repo. Set
				<code class="font-mono text-xs">API_BASE_URL</code> to use a real API.
			</div>
		{/if}
		<main class="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">
			{@render children()}
		</main>
	</Sidebar.Inset>
</Sidebar.Provider>

<!-- Toasts follow the stored preference, not only the OS, so an explicit
     light/dark choice reaches them too. -->
<Toaster position="bottom-right" theme={userPrefersMode.current} />
