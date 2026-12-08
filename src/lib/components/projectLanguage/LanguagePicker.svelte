<!--
@component
A searchable picker of the languages a project can run in, those whose fixed
respondent text is written by hand first (`isFullySupported`). Any other
language is marked partly supported: respondents see its buttons in English.
-->
<script lang="ts">
	import type { LanguageDict } from '$lib/api';
	import SearchPicker, { type PickerGroup } from '$lib/components/SearchPicker.svelte';
	import { isFullySupported, PARTIAL_SUPPORT_NOTE } from '$lib/respondentText';

	let {
		languages,
		value = $bindable(''),
		placeholder = 'Choose a language',
		id,
		disabled = false,
		label = 'Choose a language'
	}: {
		languages: LanguageDict[];
		/** The chosen language's code. '' for none. */
		value?: string;
		/** Shown in the trigger while nothing is chosen. */
		placeholder?: string;
		/** For a `<label for>` outside. */
		id?: string;
		disabled?: boolean;
		/** The trigger's accessible name. */
		label?: string;
	} = $props();

	let groups: PickerGroup<LanguageDict>[] = $derived([
		{
			key: 'full',
			title: 'Fully supported',
			items: languages.filter((l) => isFullySupported(l.code))
		},
		{
			key: 'partial',
			title: 'Partly supported',
			note: PARTIAL_SUPPORT_NOTE,
			items: languages.filter((l) => !isFullySupported(l.code))
		}
	]);

	let chosen = $derived(languages.find((l) => l.code === value));
</script>

<SearchPicker
	{groups}
	key={(l) => l.code}
	matches={(l, needle) =>
		l.name.toLowerCase().includes(needle) || l.code.toLowerCase().includes(needle)}
	isChosen={(l) => l.code === value}
	onSelect={(l) => (value = l.code)}
	{id}
	{disabled}
	{label}
	searchLabel="Search languages"
	emptyText="No languages found."
>
	{#snippet trigger()}
		{#if chosen}
			<span class="min-w-0 flex-1 truncate">
				{chosen.name}
				<span class="text-xs text-gray-500">&middot; {chosen.code}</span>
			</span>
			{#if !isFullySupported(chosen.code)}
				<span
					class="shrink-0 rounded-full bg-gray-100 px-1.5 py-0.5 text-[0.65rem] font-medium text-gray-600"
					title={PARTIAL_SUPPORT_NOTE}
				>
					Partly supported
				</span>
			{/if}
		{:else}
			<span class="flex-1 truncate text-gray-500">{placeholder}</span>
		{/if}
	{/snippet}
	{#snippet row(language)}
		<span class="min-w-0 flex-1 truncate">{language.name}</span>
		<span class="shrink-0 text-xs text-gray-400">{language.code}</span>
	{/snippet}
</SearchPicker>
