/**
 * Sidebar navigation model. Add a route here and in app-sidebar.svelte's
 * icon map when you add a section; the top bar derives its breadcrumb
 * from the same labels.
 */
export interface NavItem {
	label: string;
	href: '/' | '/items';
}

export const NAV_ITEMS: NavItem[] = [
	{ label: 'Overview', href: '/' },
	{ label: 'Items', href: '/items' }
];

export function isNavActive(href: NavItem['href'], pathname: string): boolean {
	return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
