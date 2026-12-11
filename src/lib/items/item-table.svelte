<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { statusLabel } from './logic.js';
	import type { Item } from './types.js';

	let { items }: { items: Item[] } = $props();

	function formatDate(iso: string): string {
		const date = new Date(iso);
		return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('en-GB');
	}
</script>

{#if items.length === 0}
	<div class="border border-dashed p-8 text-center">
		<p class="font-medium">No items yet</p>
		<p class="mt-1 text-sm text-muted-foreground">
			Create the first item with the form, or point API_BASE_URL at a backend that has some.
		</p>
	</div>
{:else}
	<div class="border">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Name</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head>Created</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each items as item (item.id)}
					<Table.Row>
						<Table.Cell>
							<a
								href={resolve('/items/[id]', { id: item.id })}
								class="font-medium underline-offset-4 hover:underline"
							>
								{item.name}
							</a>
							{#if item.description !== ''}
								<p class="text-xs text-muted-foreground">{item.description}</p>
							{/if}
						</Table.Cell>
						<Table.Cell>
							<Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
								{statusLabel(item.status)}
							</Badge>
						</Table.Cell>
						<Table.Cell class="font-mono text-xs">{formatDate(item.createdAt)}</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
{/if}
