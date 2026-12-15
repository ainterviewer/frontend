<script lang="ts">
	import { Tooltip } from 'bits-ui';
	import type { Snippet } from 'svelte';

	import { inHoverInfoGroup } from './HoverInfoGroup.svelte';

	let {
		text = '',
		content,
		class: className = '',
		contentClass = '',
		side = 'top',
		sideOffset = 4,
		iconColor = 'gray-400',
		iconHoverColor = 'gray-600',
		asChild = false,
		delay = 100,
		children
	}: {
		text?: string;
		content?: Snippet;
		class?: string;
		contentClass?: string;
		side?: 'top' | 'right' | 'bottom' | 'left';
		sideOffset?: number;
		iconColor?: string;
		iconHoverColor?: string;
		asChild?: boolean;
		delay?: number;
		children?: Snippet<[{ props?: Record<string, unknown> }]>;
	} = $props();

	let isDisabled = $derived(!text && !content);

	/** Inside a `HoverInfoGroup`, its provider: one tooltip open at a time. */
	const grouped = inHoverInfoGroup();
</script>

{#if grouped}
	{@render root()}
{:else}
	<Tooltip.Provider>
		{@render root()}
	</Tooltip.Provider>
{/if}

{#snippet root()}
	<Tooltip.Root delayDuration={delay} disabled={isDisabled}>
		{#if asChild}
			<Tooltip.Trigger>
				{#snippet child({ props })}
					{@render children?.({ props })}
				{/snippet}
			</Tooltip.Trigger>
		{:else}
			<Tooltip.Trigger class={className}>
				{#if children}
					{@render children({})}
				{:else}
					<i
						class={`fas fa-circle-info cursor-pointer text-${iconColor} hover:text-${iconHoverColor}`}
					></i>
				{/if}
			</Tooltip.Trigger>
		{/if}
		<Tooltip.Portal>
			<Tooltip.Content
				class={[
					'animate-in fade-in-0 zoom-in-95 z-1001 max-w-xs rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-md outline-none',
					contentClass
				]
					.filter(Boolean)
					.join(' ')}
				{side}
				{sideOffset}
			>
				{#if text}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html text}
				{:else if content}
					{@render content()}
				{/if}
			</Tooltip.Content>
		</Tooltip.Portal>
	</Tooltip.Root>
{/snippet}
