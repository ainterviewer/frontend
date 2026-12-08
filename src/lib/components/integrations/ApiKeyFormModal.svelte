<script lang="ts">
	import { type ApiKeyCreateResponse, type ApiScope, Integrations } from '$lib/api';
	import DashboardModal, { inputClass, labelClass } from '$lib/components/DashboardModal.svelte';
	import { SCOPES } from '$lib/integrations';
	import { toastApiError } from '$lib/utils/toast';

	interface Props {
		folderId: string;
		onCreated: (key: ApiKeyCreateResponse) => void;
		onClose: () => void;
	}

	let { folderId, onCreated, onClose }: Props = $props();

	const LIFETIMES = [
		{ value: 30, label: '30 days' },
		{ value: 90, label: '90 days' },
		{ value: 365, label: '1 year' },
		{ value: null, label: 'Never' }
	];

	let name = $state('');
	let scopes: ApiScope[] = $state(['interviews:read']);
	let lifetime: number | null = $state(90);

	function toggle(scope: ApiScope, on: boolean) {
		scopes = on ? [...scopes, scope] : scopes.filter((s) => s !== scope);
	}

	async function create() {
		const { data, error } = await Integrations.createApiKey({
			path: { folder_id: folderId },
			body: { name: name.trim(), scopes, expires_in_days: lifetime }
		});
		if (error || !data) {
			toastApiError(error, 'Failed to create the API key');
			return;
		}
		onCreated(data);
	}
</script>

<DashboardModal
	wide
	title="New API key"
	description="A key reads this folder's interviews through the partner API. Give each partner their own, so one can be revoked without the others."
	submitLabel="Create key"
	canSubmit={!!name.trim() && scopes.length > 0}
	onSubmit={create}
	{onClose}
>
	<div>
		<label for="api-key-name" class={labelClass}>Name</label>
		<input
			id="api-key-name"
			bind:value={name}
			maxlength="200"
			placeholder="e.g. Panel provider, production"
			class={inputClass}
		/>
	</div>

	<fieldset>
		<legend class={labelClass}>What it may read</legend>
		<div class="space-y-2">
			{#each SCOPES as scope (scope.value)}
				<label class="flex items-start gap-3">
					<input
						type="checkbox"
						checked={scopes.includes(scope.value)}
						onchange={(e) => toggle(scope.value, e.currentTarget.checked)}
						class="mt-0.5 rounded border-gray-300 text-primary focus:ring-blue-500"
					/>
					<span>
						<span class="block text-sm font-medium text-gray-700">{scope.label}</span>
						<span class="block text-xs text-gray-500">{scope.help}</span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<div>
		<label for="api-key-lifetime" class={labelClass}>Expires after</label>
		<select id="api-key-lifetime" bind:value={lifetime} class={inputClass}>
			{#each LIFETIMES as option (option.label)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
	</div>
</DashboardModal>
