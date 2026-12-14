<script lang="ts">
	import type { AnswerInputEventKind, AnswerInputEventPublic } from '$lib/api';
	import HoverInfo from '$lib/components/HoverInfo.svelte';
	import { formatDate } from '$lib/utils/datetime';

	/**
	 * What the respondent did besides typing while answering, on the
	 * transcript: pasting, dragging or copying text, or leaving the page.
	 * Recorded in every interview; one that blocks pasting records refused
	 * attempts instead of pastes.
	 *
	 * Shown on the answer, though stored on the question that was open (the
	 * answer did not exist yet); `InterviewDetail` moves it across.
	 */

	let { events }: { events: AnswerInputEventPublic[] } = $props();

	const LABELS: Record<AnswerInputEventKind, string> = {
		paste: 'Pasted',
		drop: 'Dragged in',
		blocked_paste: 'Tried to paste (blocked)',
		blocked_drop: 'Tried to drag in (blocked)',
		copy: 'Copied from the conversation',
		left_page: 'Left the page'
	};

	const ICONS: Record<AnswerInputEventKind, string> = {
		paste: 'fa-paste',
		drop: 'fa-file-import',
		blocked_paste: 'fa-ban',
		blocked_drop: 'fa-ban',
		copy: 'fa-copy',
		left_page: 'fa-arrow-up-right-from-square'
	};

	/** Text into the answer is the stronger sign, then an attempt at it. */
	const PRIORITY: AnswerInputEventKind[] = ['paste', 'drop', 'blocked_paste', 'blocked_drop'];
	let icon = $derived(
		ICONS[PRIORITY.find((kind) => events.some((event) => event.kind === kind)) ?? events[0].kind]
	);

	function measure(event: AnswerInputEventPublic): string {
		if (event.kind === 'left_page') {
			const seconds = Math.round((event.duration_ms ?? 0) / 1000);
			return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
		}
		const n = event.length ?? 0;
		return `${n} ${n === 1 ? 'character' : 'characters'}`;
	}
</script>

<HoverInfo side="left" sideOffset={8} contentClass="max-w-xs p-0" delay={80}>
	<span
		class="flex h-8 cursor-default items-center justify-center gap-1.5 rounded-lg bg-sky-50 px-2 text-sky-700"
	>
		<i class="fa-solid {icon} text-xs" aria-hidden="true"></i>
		<span class="sr-only">Pasted, copied or left the page while answering</span>
		{#if events.length > 1}
			<span class="text-xs font-medium">{events.length}</span>
		{/if}
	</span>

	{#snippet content()}
		<div class="min-w-56">
			<div
				class="flex items-center gap-2 border-b border-gray-100 px-3 py-2 text-xs font-semibold text-gray-700"
			>
				<i class="fa-solid fa-keyboard text-[10px] text-sky-600" aria-hidden="true"></i>
				While answering
			</div>
			<ul class="divide-y divide-gray-100">
				{#each events as event (event.id)}
					<li class="flex items-center justify-between gap-3 px-3 py-2 text-xs">
						<span class="flex items-center gap-1.5 text-gray-700">
							<i
								class="fa-solid {ICONS[event.kind]} w-3 text-[10px] text-gray-400"
								aria-hidden="true"
							></i>
							{LABELS[event.kind]}
							<span class="text-gray-500 tabular-nums">{measure(event)}</span>
						</span>
						<span class="text-[11px] whitespace-nowrap text-gray-400">
							{formatDate(event.created_at)}
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{/snippet}
</HoverInfo>
