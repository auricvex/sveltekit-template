<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
</script>

<div class="flex flex-col items-start gap-4 py-10">
	<p class="font-mono text-sm text-muted-foreground">{page.status}</p>
	<h1 class="text-2xl font-semibold">
		{page.status === 404 ? 'Page not found' : 'Something went wrong'}
	</h1>
	<p class="max-w-prose text-sm text-muted-foreground">
		{page.error?.message ?? 'Try again in a moment.'}
	</p>
	<Button href={resolve('/')}>Go to overview</Button>
</div>
