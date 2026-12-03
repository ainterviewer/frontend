<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import { afterNavigate, beforeNavigate, invalidate } from '$app/navigation';
	import Header from '$lib/components/Header.svelte';
	import { WhatsNewModal } from '$lib/components/modals';
	import { sidebar } from '$lib/sidebar.svelte';
	import { whatsNew } from '$lib/whatsNew.svelte';

	import type { LayoutData } from './$types';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	// Read the "already seen" marker after hydration rather than at module load,
	// so the server and the first client render agree.
	$effect(() => {
		whatsNew.hydrate();
	});

	/**
	 * How often an open dashboard re-checks its badge counts.
	 *
	 * Reports arrive over hours, so this is deliberately slow: it exists so a
	 * tab left open all afternoon notices one, not so the count is live. Every
	 * navigation re-runs the layout load anyway, and acting on a report
	 * invalidates it immediately.
	 */
	const NOTIFICATION_POLL_MS = 5 * 60 * 1000;

	// Pages scroll <main>, not the window, so SvelteKit's own scroll handling
	// does nothing for them and <main> keeps its offset across navigations.
	// Leaving the main dashboard remembers where it was, coming back restores
	// it, and the page it leads to starts at the top.
	let main = $state<HTMLElement>();
	let dashboardScroll = 0;
	const DASHBOARD = '/dashboard';

	beforeNavigate(({ from, to }) => {
		if (main && from?.route.id === DASHBOARD && to?.route.id !== DASHBOARD) {
			dashboardScroll = main.scrollTop;
		}
	});

	afterNavigate(({ from, to }) => {
		if (!main || !from || from.route.id === to?.route.id) return;
		if (to?.route.id === DASHBOARD) main.scrollTop = dashboardScroll;
		else if (from.route.id === DASHBOARD) main.scrollTop = 0;
	});

	onMount(() => {
		// Only `app:notifications` is invalidated, not the whole load: this must
		// not refetch the project, its permissions and the release list every
		// five minutes, and it must not disturb a route's own data.
		const refresh = () => {
			// A hidden tab is not being read, and a laptop that was asleep would
			// otherwise fire every missed interval at once on waking.
			if (document.visibilityState !== 'visible') return;
			invalidate('app:notifications');
		};

		const timer = setInterval(refresh, NOTIFICATION_POLL_MS);
		// Coming back to the tab is exactly when the count is most likely stale.
		document.addEventListener('visibilitychange', refresh);

		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', refresh);
		};
	});
</script>

<Header {data} />

<!-- Rendered once here: the sidebar is per-route, but both it and the header
     open this dialog. -->
<WhatsNewModal releases={data.releases} docsUrl={data.instance?.docs_url} />

<div class="bg-dark">
	<!-- How tall a table card may grow before it scrolls its own rows instead of
	     pushing the page down; DataTable reads this. Derived from this element:
	     the viewport less the header above it (mt-11), its own py-10, 2.5rem of
	     slack (the worst case, since a table page may sit above an action bar),
	     and roughly a page heading's worth of room, so the card still ends inside
	     the viewport. -->
	<main
		bind:this={main}
		style="--table-max-h: calc(100vh - 2.75rem - 5rem - 2.5rem - 3.5rem)"
		class={[
			'mt-11 flex h-[calc(100vh-2.75rem)] flex-col items-center overflow-y-auto rounded-b-[10px] border-r-6 border-b-6 border-r-dark border-b-dark bg-light py-10 transition-all duration-500',
			sidebar.collapsed ? 'ml-[70px]' : 'ml-sidebar-expanded'
		].join(' ')}
	>
		<!-- shrink-0: as a flex item of the scrolling <main> it would otherwise
		     shrink to min-h-full and let a long page overflow it, which drops
		     <main>'s bottom padding from the scroll area. That padding is also the
		     gap under a route's action bar: sticky, the bar pins inside it, and at
		     rest at the foot of the page it sits on it, so the two match.
		     A page that fills the viewport and scrolls inside its own panels
		     (explore, codebook) marks its root `data-fill-viewport` and gets the
		     shrink back: held to the viewport, the column has a definite height
		     for the page's `flex-1 min-h-0` panels to divide, where grown to its
		     content it would hand them their full height and scroll the page. -->
		<div class="flex min-h-full w-[90%] shrink-0 flex-col has-[[data-fill-viewport]]:shrink">
			{@render children()}
		</div>
	</main>
</div>
