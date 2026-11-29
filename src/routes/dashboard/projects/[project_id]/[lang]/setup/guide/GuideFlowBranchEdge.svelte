<script lang="ts">
	import { BaseEdge, type Edge, type EdgeProps, getSmoothStepPath } from '@xyflow/svelte';

	// Guide order into or out of alternatives: one rounded step between the centre
	// line and a side. `bend: 'target'` turns just above the target, so the lines
	// from the alternatives meet on one horizontal however tall either card is.
	type BranchEdge = Edge<{ bend?: 'middle' | 'target' }, 'branch'>;
	let {
		id,
		sourceX,
		sourceY,
		sourcePosition,
		targetX,
		targetY,
		targetPosition,
		data,
		markerEnd,
		style
	}: EdgeProps<BranchEdge> = $props();

	const path = $derived(
		getSmoothStepPath({
			sourceX,
			sourceY,
			sourcePosition,
			targetX,
			targetY,
			targetPosition,
			borderRadius: 12,
			offset: 16,
			centerY: data?.bend === 'target' ? targetY - 28 : (sourceY + targetY) / 2
		})[0]
	);
</script>

<BaseEdge {id} {path} {markerEnd} {style} />
