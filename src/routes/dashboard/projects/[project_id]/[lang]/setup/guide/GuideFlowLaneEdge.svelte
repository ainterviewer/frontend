<script lang="ts">
	import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/svelte';

	// Read dependencies run to the left of the guide, conditional continuations to its
	// right. The layout places each vertical lane (`laneX`), nesting shorter lanes
	// inside longer ones so they do not cross. Arrows from cards beside a question
	// drop straight down from the card (`down`), or run down the gap between them.
	type LaneEdge = Edge<
		{ laneX?: number; down?: boolean },
		'dependency' | 'continuation' | 'beside'
	>;
	let {
		id,
		sourceX,
		sourceY,
		targetX,
		targetY,
		data,
		label,
		markerEnd,
		style
	}: EdgeProps<LaneEdge> = $props();

	const laneX = $derived(data?.down ? sourceX : (data?.laneX ?? Math.max(sourceX, targetX) + 52));
	const path = $derived(`M ${sourceX} ${sourceY} H ${laneX} V ${targetY} H ${targetX}`);
</script>

<BaseEdge {id} {path} {label} labelX={laneX} labelY={(sourceY + targetY) / 2} {markerEnd} {style} />
