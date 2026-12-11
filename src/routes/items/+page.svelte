<script lang="ts">
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import ItemTable from '#lib/items/item-table.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let lastToasted = $state<string | null>(null);
	$effect(() => {
		const createdName = form?.createdName ?? null;
		if (createdName !== null && createdName !== lastToasted) {
			lastToasted = createdName;
			toast.success(`Item created: ${createdName}`);
		}
	});
</script>

<div class="flex flex-col gap-6">
	<div>
		<h1 class="text-2xl font-semibold">Items</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			The example feature: a streamed list, a validated create form, and a detail page, all behind
			the typed API client. With API_BASE_URL unset it runs on in-repo stub data.
		</p>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>Create item</Card.Title>
			<Card.Description>
				Validation runs on the server; errors come back per field.
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<form method="POST" action="?/create" use:enhance class="flex flex-col gap-4">
				<div class="flex flex-col gap-2">
					<Label for="name">Name</Label>
					<Input
						id="name"
						name="name"
						value={form?.values.name ?? ''}
						aria-invalid={form?.errors.name !== undefined}
						placeholder="Example item"
					/>
					{#if form?.errors.name}
						<p class="text-xs text-destructive">{form.errors.name}</p>
					{/if}
				</div>
				<div class="flex flex-col gap-2">
					<Label for="description">Description</Label>
					<Textarea
						id="description"
						name="description"
						value={form?.values.description ?? ''}
						aria-invalid={form?.errors.description !== undefined}
						placeholder="What is this item?"
					/>
					{#if form?.errors.description}
						<p class="text-xs text-destructive">{form.errors.description}</p>
					{/if}
				</div>
				{#if form?.createError}
					<Alert.Root variant="destructive">
						<Alert.Title>Could not create item</Alert.Title>
						<Alert.Description>{form.createError}</Alert.Description>
					</Alert.Root>
				{/if}
				<div>
					<Button type="submit">Create item</Button>
				</div>
			</form>
		</Card.Content>
	</Card.Root>

	{#await data.items}
		<div class="flex flex-col gap-2" aria-label="Loading items">
			<Skeleton class="h-10 w-full" />
			<Skeleton class="h-10 w-full" />
			<Skeleton class="h-10 w-full" />
		</div>
	{:then items}
		<ItemTable {items} />
	{:catch error}
		<Alert.Root variant="destructive">
			<Alert.Title>Could not load items</Alert.Title>
			<Alert.Description>
				{error instanceof Error ? error.message : 'The items API could not be reached.'}
			</Alert.Description>
		</Alert.Root>
	{/await}
</div>
