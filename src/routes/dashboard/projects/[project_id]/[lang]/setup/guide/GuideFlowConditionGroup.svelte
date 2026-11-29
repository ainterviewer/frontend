<script lang="ts">
	import { Handle, type Node, type NodeProps, Position } from '@xyflow/svelte';

	// `beside`: checked while its question is asked, so out of guide order.
	let { data }: NodeProps<Node<{ grouped: boolean; beside?: boolean }, 'conditions'>> = $props();
</script>

<div
	class={[
		'relative h-full w-full',
		data.grouped && 'rounded-xl border border-slate-300 bg-slate-100'
	]}
>
	{#if !data.beside}
		<Handle type="target" position={Position.Top} class="!h-2 !w-2 !border-white !bg-gray-400" />
		<Handle type="source" position={Position.Bottom} class="!h-2 !w-2 !border-white !bg-gray-400" />
	{/if}
	<Handle id="dependency-in" type="target" position={Position.Left} class="!opacity-0" />
	<!-- From a question to the conditions checked while asking it, beside it. -->
	<Handle id="during-in" type="target" position={Position.Left} class="!top-[16px] !opacity-0" />
	<Handle
		id="continuation-in"
		type="target"
		position={Position.Right}
		class="!top-[12px] !opacity-0"
	/>
</div>
