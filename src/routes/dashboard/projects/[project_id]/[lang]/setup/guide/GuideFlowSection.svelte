<script lang="ts">
	import { type Node, type NodeProps, ViewportPortal } from '@xyflow/svelte';

	type SectionData = { label: string; questionCount: number; number: number };
	type SectionNode = Node<SectionData, 'section'>;

	let { data, positionAbsoluteX, positionAbsoluteY }: NodeProps<SectionNode> = $props();
</script>

<div class="h-full w-full rounded-xl border-2 border-violet-200 bg-violet-50/60"></div>
<ViewportPortal
	target="front"
	class="pointer-events-none absolute z-10 flex w-max max-w-64 items-start gap-2 rounded-md border border-violet-100 bg-violet-50/70 px-2 py-1 text-violet-950"
	style="left: {positionAbsoluteX + 8}px; top: {positionAbsoluteY + 8}px"
>
	<i class="fa-solid fa-layer-group mt-0.5 text-xs" aria-hidden="true"></i>
	<div class="min-w-0">
		<p class="text-xs font-semibold text-violet-700">Section {data.number}</p>
		<p class="line-clamp-2 text-sm leading-snug font-semibold [overflow-wrap:anywhere]">
			{data.label}
		</p>
		<p class="mt-1 text-[11px] text-violet-700">
			{data.questionCount} question{data.questionCount === 1 ? '' : 's'}
		</p>
	</div>
</ViewportPortal>
