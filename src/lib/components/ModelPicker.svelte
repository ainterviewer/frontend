<!--
@component
A searchable picker of the models a project may use, grouped by whether
respondents' answers may be sent to them (`test_only`, see
`$lib/content/models`). Single choice binds `value`; with `multiple` it binds
`values` and stays open while models are ticked.
-->
<script lang="ts">
	import type { ModelOption } from '$lib/api/types.gen';
	import { describeModel, withCurrent } from '$lib/content/models';

	import SearchPicker, { type PickerGroup } from './SearchPicker.svelte';

	let {
		models,
		value = $bindable(''),
		values = $bindable([]),
		multiple = false,
		max,
		placeholder = 'Choose a model',
		id,
		disabled = false,
		label = 'Choose a model',
		onchange
	}: {
		models: ModelOption[];
		/** The chosen model, single choice. '' for none. */
		value?: string;
		/** The chosen models, with `multiple`. */
		values?: string[];
		multiple?: boolean;
		/** With `multiple`, how many may be ticked. */
		max?: number;
		/** Shown in the trigger while nothing is chosen. */
		placeholder?: string;
		/** For a `<label for>` outside. */
		id?: string;
		disabled?: boolean;
		/** The popover's heading and the trigger's accessible name. */
		label?: string;
		/** Called with the new choice after it is made. */
		onchange?: (value: string) => void;
	} = $props();

	// A configured model no longer offered is kept, so the trigger can name it.
	let options = $derived(multiple ? models : withCurrent(models, value));

	let groups: PickerGroup<ModelOption>[] = $derived([
		{
			key: 'respondents',
			title: 'For respondents',
			items: options.filter((m) => !m.test_only)
		},
		{
			key: 'test',
			title: 'Test interviews only',
			note: "Respondents' answers may not be sent to these.",
			items: options.filter((m) => m.test_only)
		}
	]);

	let chosen = $derived(options.find((m) => m.id === value));
	let full = $derived(max !== undefined && values.length >= max);

	function isChosen(model: ModelOption) {
		return multiple ? values.includes(model.id) : model.id === value;
	}

	function select(model: ModelOption) {
		if (!multiple) value = model.id;
		else if (values.includes(model.id)) values = values.filter((v) => v !== model.id);
		else values = [...values, model.id];
		onchange?.(model.id);
	}
</script>

{#snippet testOnlyBadge()}
	<span
		class="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[0.65rem] font-medium text-amber-800"
	>
		Test only
	</span>
{/snippet}

<SearchPicker
	{groups}
	key={(m) => m.id}
	matches={(m, needle) => m.id.toLowerCase().includes(needle)}
	{isChosen}
	isDisabled={(m) => multiple && full && !isChosen(m)}
	onSelect={select}
	{multiple}
	{id}
	{disabled}
	{label}
	title={label}
	searchLabel="Search models"
	emptyText="No models found."
>
	{#snippet trigger()}
		{#if multiple}
			{#if values.length === 0}
				<span class="flex-1 truncate text-gray-500">{placeholder}</span>
			{:else}
				<span class="flex-1 truncate">
					{values.map((v) => describeModel(v).name).join(', ')}
				</span>
				<span class="shrink-0 text-xs text-gray-500">{values.length}</span>
			{/if}
		{:else if chosen}
			{@const { provider, name } = describeModel(chosen.id)}
			<span class="min-w-0 flex-1 truncate">
				{name}
				<span class="text-xs text-gray-500">&middot; {provider}</span>
			</span>
			{#if chosen.test_only}{@render testOnlyBadge()}{/if}
		{:else}
			<span class="flex-1 truncate text-gray-500">{placeholder}</span>
		{/if}
	{/snippet}
	{#snippet heading()}
		{#if multiple && max !== undefined}
			<span class="text-xs font-normal text-gray-500">
				{values.length} of at most {max}
			</span>
		{/if}
	{/snippet}
	{#snippet row(model)}
		{@const { provider, name } = describeModel(model.id)}
		<span class="min-w-0 flex-1">
			<span class="block truncate">{name}</span>
			<span class="block text-xs text-gray-400">{provider}</span>
		</span>
	{/snippet}
</SearchPicker>
