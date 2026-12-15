<script lang="ts" module>
	import { createContext } from 'svelte';

	/** Set inside a `HoverInfoGroup`: its `HoverInfo`s share its provider. */
	export const [, setHoverInfoGroup, inHoverInfoGroup] = createContext<true>();
</script>

<script lang="ts">
	import { Tooltip } from 'bits-ui';
	import type { Snippet } from 'svelte';

	/**
	 * One tooltip provider for the `HoverInfo`s inside, so at most one of them
	 * is open: opening the next closes the last. Without it, tooltips on
	 * triggers that sit close together (a row of avatars) open on top of each
	 * other while the first waits out its hover grace.
	 */
	let { delay = 100, children }: { delay?: number; children: Snippet } = $props();

	setHoverInfoGroup(true);
</script>

<Tooltip.Provider delayDuration={delay}>
	{@render children()}
</Tooltip.Provider>
