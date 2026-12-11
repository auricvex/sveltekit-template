<script lang="ts">
	import { resolve } from '$app/paths';
	import ItemTable from '#lib/items/item-table.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const stats = $derived(
		data.summary === null
			? []
			: [
					{ label: 'Total items', value: data.summary.total },
					{ label: 'Active', value: data.summary.active },
					{ label: 'Archived', value: data.summary.archived }
				]
	);
</script>

<div class="flex flex-col gap-6">
	<div>
		<h1 class="text-2xl font-semibold">Overview</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			A dashboard shell with a typed API boundary and one example feature. Replace the example with
			your own routes; keep the shell, the client, and the gate.
		</p>
	</div>

	{#if data.loadError !== null}
		<Alert.Root variant="destructive">
			<Alert.Title>Could not load items</Alert.Title>
			<Alert.Description>{data.loadError}</Alert.Description>
		</Alert.Root>
	{:else}
		<div class="grid gap-4 sm:grid-cols-3">
			{#each stats as stat (stat.label)}
				<Card.Root>
					<Card.Header>
						<Card.Description>{stat.label}</Card.Description>
						<Card.Title class="text-3xl">{stat.value}</Card.Title>
					</Card.Header>
				</Card.Root>
			{/each}
		</div>

		<section class="flex flex-col gap-3">
			<div class="flex items-center justify-between">
				<h2 class="text-lg font-semibold">Recent items</h2>
				<Button href={resolve('/items')} variant="outline" size="sm">View all items</Button>
			</div>
			<ItemTable items={data.recent} />
		</section>
	{/if}
</div>
