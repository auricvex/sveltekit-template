<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import ThemeToggle from './theme-toggle.svelte';

	interface Crumb {
		label: string;
		href?: '/' | '/items';
	}

	const crumbs = $derived.by((): Crumb[] => {
		const pathname = page.url.pathname;
		if (pathname === '/') return [{ label: 'Overview' }];
		if (pathname === '/items') {
			return [{ label: 'Overview', href: '/' }, { label: 'Items' }];
		}
		if (pathname.startsWith('/items/')) {
			return [
				{ label: 'Overview', href: '/' },
				{ label: 'Items', href: '/items' },
				{ label: decodeURIComponent(pathname.slice('/items/'.length)) }
			];
		}
		return [{ label: 'Overview', href: '/' }, { label: pathname.slice(1) }];
	});
</script>

<header class="flex h-12 shrink-0 items-center gap-2 border-b px-4">
	<Sidebar.Trigger />
	<Separator orientation="vertical" class="h-4" />
	<Breadcrumb.Root>
		<Breadcrumb.List>
			{#each crumbs as crumb, index (index)}
				<Breadcrumb.Item>
					{#if crumb.href !== undefined}
						<Breadcrumb.Link href={resolve(crumb.href)}>{crumb.label}</Breadcrumb.Link>
					{:else}
						<Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
					{/if}
				</Breadcrumb.Item>
				{#if index < crumbs.length - 1}
					<Breadcrumb.Separator />
				{/if}
			{/each}
		</Breadcrumb.List>
	</Breadcrumb.Root>
	<div class="ml-auto">
		<ThemeToggle />
	</div>
</header>
