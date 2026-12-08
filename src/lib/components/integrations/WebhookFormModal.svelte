<script lang="ts">
	import { untrack } from 'svelte';

	import {
		Integrations,
		type WebhookEndpointCreateResponse,
		type WebhookEndpointPublic,
		type WebhookEvent
	} from '$lib/api';
	import DashboardModal, { inputClass, labelClass } from '$lib/components/DashboardModal.svelte';
	import { EVENTS } from '$lib/integrations';
	import { errorReason, hasErrorCode } from '$lib/utils/errors';
	import { toastApiError } from '$lib/utils/toast';

	interface Props {
		folderId: string;
		/** Editing this endpoint; without it, a new one is made. */
		endpoint?: WebhookEndpointPublic;
		/** For a new one: the projects it reports on, null for the whole folder. */
		projectIds?: string[] | null;
		/** A new endpoint comes with its signing secret, shown once. */
		onSaved: (endpoint: WebhookEndpointPublic | WebhookEndpointCreateResponse) => void;
		onClose: () => void;
	}

	let { folderId, endpoint, projectIds = null, onSaved, onClose }: Props = $props();

	// Seeded once: the dialog is mounted afresh for each endpoint it edits.
	const initial = untrack(() => endpoint);
	let url = $state(initial?.url ?? '');
	let events: WebhookEvent[] = $state(initial?.events ?? EVENTS.map((e) => e.value));
	let includeTests = $state(initial?.include_tests ?? false);
	let description = $state(initial?.description ?? '');
	// Why the URL was refused, shown under the field rather than in a toast.
	let urlError: string | null = $state(null);

	function toggle(event: WebhookEvent, on: boolean) {
		events = on ? [...events, event] : events.filter((e) => e !== event);
	}

	async function save() {
		urlError = null;
		const body = {
			url: url.trim(),
			events,
			include_tests: includeTests,
			description: description.trim() || null
		};
		const { data, error } = endpoint
			? await Integrations.updateWebhook({
					path: { folder_id: folderId, webhook_id: endpoint.id },
					body
				})
			: await Integrations.createWebhook({
					path: { folder_id: folderId },
					body: { ...body, project_ids: projectIds }
				});
		if (hasErrorCode(error, 'webhook_url_invalid')) {
			urlError = errorReason(error) ?? 'This URL cannot be used.';
			return;
		}
		if (error || !data) {
			toastApiError(error, 'Failed to save the webhook');
			return;
		}
		onSaved(data);
	}
</script>

<DashboardModal
	wide
	title={endpoint ? 'Edit webhook' : 'Add webhook'}
	description="Each event is POSTed to this URL as JSON, signed with the webhook's secret. It says when something happened; the partner API, with a key, says what was said."
	submitLabel={endpoint ? 'Save' : 'Add webhook'}
	canSubmit={!!url.trim() && events.length > 0}
	onSubmit={save}
	{onClose}
>
	<div>
		<label for="webhook-url" class={labelClass}>URL</label>
		<input
			id="webhook-url"
			type="url"
			bind:value={url}
			oninput={() => (urlError = null)}
			placeholder="https://partner.example.com/webhooks/ainterviewer"
			aria-invalid={urlError ? 'true' : undefined}
			aria-describedby={urlError ? 'webhook-url-error' : undefined}
			class={[inputClass, urlError && 'border-red-400']}
		/>
		{#if urlError}
			<p id="webhook-url-error" class="mt-1 text-xs text-red-600">{urlError}</p>
		{:else}
			<p class="mt-1 text-xs text-gray-500">
				Must be https and reachable from the internet. Redirects are not followed.
			</p>
		{/if}
	</div>

	<fieldset>
		<legend class={labelClass}>Events</legend>
		<div class="space-y-2">
			{#each EVENTS as event (event.value)}
				<label class="flex items-start gap-3">
					<input
						type="checkbox"
						checked={events.includes(event.value)}
						onchange={(e) => toggle(event.value, e.currentTarget.checked)}
						class="mt-0.5 rounded border-gray-300 text-primary focus:ring-blue-500"
					/>
					<span>
						<span class="block text-sm font-medium text-gray-700">{event.label}</span>
						<span class="block text-xs text-gray-500">{event.help}</span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>

	<label class="flex items-start gap-3">
		<input
			type="checkbox"
			bind:checked={includeTests}
			class="mt-0.5 rounded border-gray-300 text-primary focus:ring-blue-500"
		/>
		<span>
			<span class="block text-sm font-medium text-gray-700">Include manual test interviews</span>
			<span class="block text-xs text-gray-500">
				Tests you run yourself and from shared test links, for piloting the integration. Simulated
				interviews are never sent.
			</span>
		</span>
	</label>

	<div>
		<label for="webhook-description" class={labelClass}>Description (optional)</label>
		<input
			id="webhook-description"
			bind:value={description}
			maxlength="500"
			placeholder="e.g. Panel provider completion feed"
			class={inputClass}
		/>
	</div>
</DashboardModal>
