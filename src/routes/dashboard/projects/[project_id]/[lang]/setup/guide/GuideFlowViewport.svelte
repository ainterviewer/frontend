<script lang="ts">
	import {
		getViewportForBounds,
		useNodesInitialized,
		useSvelteFlow,
		useSvelteFlowStore
	} from '@xyflow/svelte';

	/** An element that may float over the canvas's right side; focus centers left of it. */
	let { overlayId }: { overlayId?: string } = $props();

	const { getNodesBounds, getZoom, setViewport } = useSvelteFlow();
	const flow = useSvelteFlowStore();
	const nodesInitialized = useNodesInitialized();

	// Start at the top of the guide, as wide as it is: the lanes either side of the
	// questions show from the first view, and the guide reads down from there.
	let started = false;
	$effect(() => {
		if (started || !nodesInitialized.current) return;
		started = true;
		const bounds = getNodesBounds(flow.nodes);
		const width = flow.domNode?.clientWidth ?? flow.width;
		const padding = 24;
		const zoom = Math.max(flow.minZoom, Math.min(1, (width - 2 * padding) / bounds.width));
		void setViewport({
			x: (width - bounds.width * zoom) / 2 - bounds.x * zoom,
			y: padding - bounds.y * zoom,
			zoom
		});
	});

	function coveredWidth(canvas: HTMLElement | null | undefined) {
		const overlay = overlayId ? document.getElementById(overlayId) : null;
		if (!canvas || !overlay || overlay.hidden) return 0;
		const area = canvas.getBoundingClientRect();
		const cover = overlay.getBoundingClientRect();
		// Stacked below the canvas, the panel covers nothing.
		if (cover.top >= area.bottom || cover.left <= area.left) return 0;
		return Math.max(0, area.right - cover.left);
	}

	export function focus(nodeIds: string[], includeDependencyLanes: boolean) {
		const bounds = getNodesBounds(nodeIds);
		if (includeDependencyLanes) {
			// The dependency lanes run between the question cards and the section's left edge.
			bounds.width += bounds.x;
			bounds.x = 0;
		}
		const width = flow.domNode?.clientWidth ?? flow.width;
		const visibleWidth = Math.max(width - coveredWidth(flow.domNode), width / 3);
		const viewport = getViewportForBounds(
			bounds,
			visibleWidth,
			flow.domNode?.clientHeight ?? flow.height,
			flow.minZoom,
			Math.min(getZoom(), 1),
			'12%'
		);
		const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250;
		void setViewport(viewport, { duration });
	}
</script>
