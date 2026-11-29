<script lang="ts">
	import { Handle, type Node, type NodeProps, Position } from '@xyflow/svelte';

	import { getCardHeightReporter } from './guideFlowContext';

	type FlowNodeData = {
		kind: 'start' | 'question' | 'outro' | 'end' | 'action' | 'fork';
		label: string;
		eyebrow?: string;
		meta?: string;
		survey?: string;
		// When the question is asked, on a branch of a fork.
		branch?: string;
		cardClass?: string;
		dependencyHandles?: 'out' | 'in' | 'both';
		// Where a condition card's arrow leaves it. Beside a question: from the
		// bottom left, or, above another card, from the left into the gap, low
		// enough to pass under the line from the question.
		continues?: 'right' | 'left' | 'bottom';
		// Conditions checked while the question is asked sit to its right.
		during?: boolean;
	};
	let { id, data }: NodeProps<Node<FlowNodeData, 'guide'>> = $props();

	const reportHeight = getCardHeightReporter();
</script>

<div class="relative w-58" bind:offsetHeight={null, (height) => height && reportHeight(id, height)}>
	{#if data.kind !== 'start' && data.kind !== 'action' && data.kind !== 'end'}
		<Handle type="target" position={Position.Top} class="!h-2 !w-2 !border-white !bg-gray-400" />
	{/if}
	<div
		class={[
			'rounded-lg border px-3 py-2 shadow-sm',
			data.cardClass ?? 'border-gray-300 bg-white text-gray-800'
		]}
	>
		{#if data.branch}
			<p
				class="-mx-1 mb-1.5 truncate rounded bg-teal-50 px-1 py-0.5 text-[11px] font-medium text-teal-900"
			>
				<i class="fa-solid fa-code-branch" aria-hidden="true"></i>
				{data.branch}
			</p>
		{/if}
		<p class="mb-1 text-xs leading-tight font-semibold">{data.eyebrow ?? data.kind}</p>
		<p class="line-clamp-2 text-sm leading-snug [overflow-wrap:anywhere]">{data.label}</p>
		{#if data.survey}
			<span class="mt-1 inline-block rounded bg-sky-100 px-1.5 py-0.5 text-[11px] text-sky-900">
				<i class="fa-solid fa-list-check" aria-hidden="true"></i>
				{data.survey}
			</span>
		{/if}
		{#if data.meta}
			<p class="mt-1 truncate text-xs">{data.meta}</p>
		{/if}
	</div>
	{#if data.kind === 'question' || data.kind === 'start' || data.kind === 'fork'}
		<Handle type="source" position={Position.Bottom} class="!h-2 !w-2 !border-white !bg-gray-400" />
	{/if}
	{#if data.kind === 'question' || data.kind === 'outro' || data.kind === 'fork'}
		<Handle
			id="continuation-in"
			type="target"
			position={Position.Right}
			class="!top-[12px] !opacity-0"
		/>
	{/if}
	{#if data.continues}
		<Handle
			id="continuation-out"
			type="source"
			position={{ right: Position.Right, left: Position.Left, bottom: Position.Bottom }[
				data.continues
			]}
			class={[
				'!h-2 !w-2 !border-white !bg-gray-400',
				data.continues === 'left' && '!top-[calc(100%-12px)]',
				data.continues === 'bottom' && '!left-[16px]'
			]}
		/>
	{/if}
	{#if data.during}
		<!-- Level with the side group's handle (GuideFlowConditionGroup), 28px lower. -->
		<Handle
			id="during-out"
			type="source"
			position={Position.Right}
			class="!top-[44px] !opacity-0"
		/>
	{/if}
	{#if data.dependencyHandles === 'out' || data.dependencyHandles === 'both'}
		<Handle
			id="dependency-out"
			type="source"
			position={Position.Left}
			class="!top-1/3 !h-2 !w-2 !bg-violet-500"
		/>
	{/if}
	{#if data.dependencyHandles === 'in' || data.dependencyHandles === 'both'}
		<Handle
			id="dependency-in"
			type="target"
			position={Position.Left}
			class={['!h-2 !w-2 !bg-violet-500', data.dependencyHandles === 'both' && '!top-2/3']}
		/>
	{/if}
</div>
