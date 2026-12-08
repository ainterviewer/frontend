<script lang="ts">
	import { onMount } from 'svelte';

	import { Integrations, type WebhookEndpointPublic } from '$lib/api';
	import SecretModal from '$lib/components/integrations/SecretModal.svelte';
	import WebhookCard from '$lib/components/integrations/WebhookCard.svelte';
	import WebhookFormModal from '$lib/components/integrations/WebhookFormModal.svelte';
	import { webhookReach } from '$lib/integrations';
	import { toastApiError } from '$lib/utils/toast';

	interface Props {
		projectId: string;
		folderId: string;
	}

	let { projectId, folderId }: Props = $props();

	let endpoints: WebhookEndpointPublic[] = $state([]);
	let loaded = $state(false);
	type Dialog =
		{ kind: 'form'; endpoint?: WebhookEndpointPublic } | { kind: 'secret'; secret: string };
	let dialog = $state.raw<Dialog | null>(null);

	// This project's own webhooks, which are changed here, then those that
	// also report on it but belong to the folder.
	let own = $derived(endpoints.filter((e) => webhookReach(e, projectId) === 'project'));
	let inherited = $derived(
		endpoints.filter((e) => ['folder', 'shared'].includes(webhookReach(e, projectId)))
	);

	onMount(async () => {
		const { data, error } = await Integrations.getWebhooks({ path: { folder_id: folderId } });
		if (error || !data) {
			toastApiError(error, 'Failed to load the webhooks');
			return;
		}
		endpoints = data;
		loaded = true;
	});

	function replace(next: WebhookEndpointPublic) {
		endpoints = endpoints.some((e) => e.id === next.id)
			? endpoints.map((e) => (e.id === next.id ? next : e))
			: [...endpoints, next];
	}
</script>

<p class="mt-1 mb-4 text-sm text-gray-600">
	Tell a partner's system when respondents start, finish or abandon this project's interviews, such
	as a survey panel marking its respondents complete. Only distributed interviews are sent, unless a
	webhook includes manual tests. API keys for reading the interviews are managed in the folder's
	Integrations.
</p>

{#if loaded}
	<div class="space-y-3">
		{#each own as endpoint (endpoint.id)}
			<WebhookCard
				{endpoint}
				{folderId}
				onChanged={replace}
				onDeleted={() => (endpoints = endpoints.filter((e) => e.id !== endpoint.id))}
				onEdit={() => (dialog = { kind: 'form', endpoint })}
			/>
		{/each}
		{#each inherited as endpoint (endpoint.id)}
			<WebhookCard {endpoint} {folderId} editable={false}>
				{#snippet note()}
					<i class="fa-solid fa-folder mr-1"></i>
					{endpoint.project_ids == null
						? 'Reports on every project in this folder.'
						: 'Reports on this and other projects in the folder.'}
					Change it in the folder's Integrations.
				{/snippet}
			</WebhookCard>
		{/each}
		{#if own.length === 0 && inherited.length === 0}
			<p class="text-sm text-gray-500">No webhooks report on this project yet.</p>
		{/if}
	</div>
{/if}

<div class="mt-4 flex justify-end">
	<button
		type="button"
		disabled={!loaded}
		onclick={() => (dialog = { kind: 'form' })}
		class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-dark disabled:cursor-not-allowed disabled:opacity-50"
	>
		<i class="fa-solid fa-plus mr-1"></i> Add webhook
	</button>
</div>

{#if dialog?.kind === 'form'}
	<WebhookFormModal
		{folderId}
		endpoint={dialog.endpoint}
		projectIds={[projectId]}
		onSaved={(saved) => {
			replace(saved);
			dialog = 'secret' in saved ? { kind: 'secret', secret: saved.secret } : null;
		}}
		onClose={() => (dialog = null)}
	/>
{:else if dialog?.kind === 'secret'}
	<SecretModal
		title="Webhook signing secret"
		description="Give it to the partner: every delivery carries an X-AInterviewer-Signature made with it, which they check to know the request came from us."
		value={dialog.secret}
		onClose={() => (dialog = null)}
	/>
{/if}
