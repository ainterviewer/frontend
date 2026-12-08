<script lang="ts">
	import { onMount } from 'svelte';

	import type { LanguageDict } from '$lib/api';
	import { Default } from '$lib/api';
	import DashboardModal, { labelClass } from '$lib/components/DashboardModal.svelte';
	import { toastApiError } from '$lib/utils/toast';

	import LanguagePicker from './LanguagePicker.svelte';

	let {
		onAdd,
		onClose,
		existingLanguageCodes
	}: {
		/** Adds the language; throwing keeps the dialog open. */
		onAdd: (code: string, translate: boolean) => Promise<void>;
		onClose: () => void;
		existingLanguageCodes: string[];
	} = $props();

	/** Null while loading. */
	let languages = $state<LanguageDict[] | null>(null);
	let error = $state<string | null>(null);
	let code = $state('');
	let translate = $state(true);

	let offered = $derived(
		(languages ?? []).filter((lang) => !existingLanguageCodes.includes(lang.code))
	);

	onMount(async () => {
		const { data, error: apiError } = await Default.getLanguages();
		if (apiError || !data) {
			error = 'Failed to load languages.';
			return;
		}
		languages = data;
	});

	async function handleAdd() {
		try {
			await onAdd(code, translate);
			onClose();
		} catch (err) {
			toastApiError(err, 'Failed to add language');
		}
	}
</script>

<DashboardModal
	title="Add language"
	submitLabel="Add language"
	canSubmit={!!code}
	onSubmit={handleAdd}
	{onClose}
>
	<div>
		<label class={labelClass} for="add-language">Language</label>
		{#if error}
			<p class="text-sm text-red-500">{error}</p>
		{:else}
			<LanguagePicker
				id="add-language"
				languages={offered}
				bind:value={code}
				disabled={languages === null}
				placeholder={languages === null ? 'Loading languages…' : 'Choose a language'}
				label="Language"
			/>
		{/if}
	</div>

	<label class="flex w-fit cursor-pointer items-center gap-2 text-sm text-gray-700">
		<input
			type="checkbox"
			class="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary"
			bind:checked={translate}
		/>
		Auto-translate content
	</label>
</DashboardModal>
