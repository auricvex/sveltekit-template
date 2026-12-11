<script lang="ts">
	import { resolve } from '$app/paths';
	import { statusLabel } from '#lib/items/logic.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(data.item);
</script>

<div class="flex flex-col gap-6">
	<div>
		<Button href={resolve('/items')} variant="ghost" size="sm" class="-ml-2">
			← Back to items
		</Button>
		<h1 class="mt-2 text-2xl font-semibold">{item.name}</h1>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>Details</Card.Title>
			<Card.Description>Loaded through the typed API client on the server.</Card.Description>
		</Card.Header>
		<Card.Content>
			<dl class="grid gap-4 sm:grid-cols-2">
				<div>
					<dt class="text-xs text-muted-foreground">Status</dt>
					<dd class="mt-1">
						<Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
							{statusLabel(item.status)}
						</Badge>
					</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">ID</dt>
					<dd class="mt-1 font-mono text-sm">{item.id}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">Created</dt>
					<dd class="mt-1 font-mono text-sm">{item.createdAt}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">Description</dt>
					<dd class="mt-1 text-sm">{item.description === '' ? '—' : item.description}</dd>
				</div>
			</dl>
		</Card.Content>
	</Card.Root>
</div>
