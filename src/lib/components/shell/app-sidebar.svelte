<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import HouseIcon from 'phosphor-svelte/lib/HouseIcon';
	import ListBulletsIcon from 'phosphor-svelte/lib/ListBulletsIcon';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { isNavActive, NAV_ITEMS, type NavItem } from './nav.js';

	const icons: Record<NavItem['href'], typeof HouseIcon> = {
		'/': HouseIcon,
		'/items': ListBulletsIcon
	};
</script>

<Sidebar.Root collapsible="icon">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg" tooltipContent="sveltekit-template">
					{#snippet child({ props })}
						<a href={resolve('/')} {...props}>
							<span
								class="flex size-8 shrink-0 items-center justify-center bg-primary font-mono text-sm font-bold text-primary-foreground"
							>
								S
							</span>
							<span class="truncate font-semibold">sveltekit-template</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>Dashboard</Sidebar.GroupLabel>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each NAV_ITEMS as item (item.href)}
						{@const Icon = icons[item.href]}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton
								isActive={isNavActive(item.href, page.url.pathname)}
								tooltipContent={item.label}
							>
								{#snippet child({ props })}
									<a href={resolve(item.href)} {...props}>
										<Icon />
										<span>{item.label}</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>
	<Sidebar.Footer>
		<p class="px-2 font-mono text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
			v0.1.0
		</p>
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
