<script lang="ts">
	import type { Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { Integrations, type WebhookDeliveryPublic, type WebhookEndpointPublic } from '$lib/api';
	import { DELIVERY_STATUS, eventLabel } from '$lib/integrations';
	import { formatDateFull, formatRelative } from '$lib/utils/datetime';
	import { toastApiError } from '$lib/utils/toast';

	interface Props {
		endpoint: WebhookEndpointPublic;
		folderId: string;
		/** Read only here: shown, but changed somewhere else. */
		editable?: boolean;
		/** Under the URL: which projects it reports on, or where to change it. */
		note?: Snippet;
		onChanged?: (endpoint: WebhookEndpointPublic) => void;
		onDeleted?: () => void;
		onEdit?: () => void;
	}

	let { endpoint, folderId, editable = true, note, onChanged, onDeleted, onEdit }: Props = $props();

	const PAGE = 10;

	let path = $derived({ folder_id: folderId, webhook_id: endpoint.id });
	let busy = $state(false);
	let confirmingDelete = $state(false);

	let showDeliveries = $state(false);
	let deliveries: WebhookDeliveryPublic[] = $state([]);
	let total = $state(0);
	let loading = $state(false);
	let openPayload: string | null = $state(null);

	async function loadDeliveries(offset = 0) {
		loading = true;
		const { data, error } = await Integrations.getWebhookDeliveries({
			path,
			query: { offset, limit: PAGE }
		});
		loading = false;
		if (error || !data) {
			toastApiError(error, 'Failed to load the deliveries');
			return;
		}
		deliveries = offset === 0 ? data.items : [...deliveries, ...data.items];
		total = data.total;
	}

	function toggleDeliveries() {
		showDeliveries = !showDeliveries;
		if (showDeliveries) loadDeliveries();
	}

	async function setEnabled(enabled: boolean) {
		busy = true;
		const { data, error } = await Integrations.updateWebhook({ path, body: { enabled } });
		busy = false;
		if (error || !data) {
			toastApiError(error, `Failed to ${enabled ? 'turn on' : 'turn off'} the webhook`);
			return;
		}
		onChanged?.(data);
	}

	async function sendTest() {
		busy = true;
		const { error } = await Integrations.testWebhook({ path });
		busy = false;
		if (error) {
			toastApiError(error, 'Failed to send a test event');
			return;
		}
		toast.success(
			endpoint.enabled
				? 'Test event queued; it goes out within a few seconds'
				: 'Test event queued; it goes out once the webhook is on'
		);
		showDeliveries = true;
		await loadDeliveries();
	}

	async function remove() {
		busy = true;
		const { error } = await Integrations.deleteWebhook({ path });
		busy = false;
		if (error) {
			toastApiError(error, 'Failed to delete the webhook');
			return;
		}
		toast.success('Webhook deleted');
		onDeleted?.();
	}

	async function retry(delivery: WebhookDeliveryPublic) {
		const { data, error } = await Integrations.retryWebhookDelivery({
			path: { ...path, delivery_id: delivery.id }
		});
		if (error || !data) {
			toastApiError(error, 'Failed to retry the delivery');
			return;
		}
		deliveries = deliveries.map((d) => (d.id === data.id ? data : d));
	}

	function outcome(delivery: WebhookDeliveryPublic): string {
		if (delivery.last_response_code) return `HTTP ${delivery.last_response_code}`;
		return delivery.last_error ?? '';
	}
</script>

<div class="rounded-md border border-gray-200">
	<div class="flex flex-wrap items-start gap-3 p-4">
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center gap-2">
				<span class="font-mono text-sm break-all text-gray-900">{endpoint.url}</span>
				{#if endpoint.enabled}
					<span class="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
						On
					</span>
				{:else}
					<span class="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-700">
						Off
					</span>
				{/if}
			</div>
			{#if endpoint.description}
				<p class="mt-0.5 text-sm text-gray-600">{endpoint.description}</p>
			{/if}
			<p class="mt-1 text-xs text-gray-500">
				{endpoint.events.map(eventLabel).join(', ')}
				{#if endpoint.include_tests}· manual tests too{/if}
				· secret {endpoint.secret_preview}
			</p>
			{#if note}
				<p class="mt-1 text-xs text-gray-500">{@render note()}</p>
			{/if}
			{#if !endpoint.enabled && endpoint.disabled_reason}
				<p class="mt-2 text-xs text-amber-800">
					<i class="fa-solid fa-circle-exclamation mr-1"></i>{endpoint.disabled_reason}
				</p>
			{:else if endpoint.consecutive_failures > 0}
				<p class="mt-2 text-xs text-amber-800">
					<i class="fa-solid fa-circle-exclamation mr-1"></i>
					{endpoint.consecutive_failures} failed
					{endpoint.consecutive_failures === 1 ? 'delivery' : 'deliveries'} in a row
				</p>
			{/if}
		</div>

		{#if editable}
			<div class="flex shrink-0 flex-wrap items-center gap-2">
				<button
					type="button"
					disabled={busy}
					onclick={() => setEnabled(!endpoint.enabled)}
					class="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
				>
					{endpoint.enabled ? 'Turn off' : 'Turn on'}
				</button>
				<button
					type="button"
					disabled={busy}
					onclick={sendTest}
					class="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
				>
					Send test
				</button>
				<button
					type="button"
					disabled={busy}
					onclick={onEdit}
					class="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-50"
				>
					Edit
				</button>
				<button
					type="button"
					disabled={busy}
					onclick={() => (confirmingDelete = true)}
					aria-label="Delete webhook"
					class="rounded-md px-2 py-1.5 text-xs text-gray-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
				>
					<i class="fa-solid fa-trash"></i>
				</button>
			</div>
		{/if}
	</div>

	{#if confirmingDelete}
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-800"
		>
			<span>Delete this webhook and its delivery history?</span>
			<span class="flex gap-2">
				<button
					type="button"
					onclick={() => (confirmingDelete = false)}
					class="rounded-md bg-white px-3 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-300"
				>
					Keep
				</button>
				<button
					type="button"
					disabled={busy}
					onclick={remove}
					class="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
				>
					Delete
				</button>
			</span>
		</div>
	{/if}

	<div class="border-t border-gray-100">
		<button
			type="button"
			onclick={toggleDeliveries}
			aria-expanded={showDeliveries}
			class="flex w-full items-center justify-between px-4 py-2 text-left text-xs font-medium text-gray-600 hover:bg-gray-50"
		>
			Recent deliveries
			<i
				class="fa-solid fa-chevron-down text-gray-400 transition-transform"
				class:rotate-180={showDeliveries}
			></i>
		</button>

		{#if showDeliveries}
			<div class="px-4 pb-3">
				{#if loading && deliveries.length === 0}
					<p class="py-2 text-xs text-gray-500">Loading…</p>
				{:else if deliveries.length === 0}
					<p class="py-2 text-xs text-gray-500">
						Nothing sent yet. Events appear here as interviews start and end.
					</p>
				{:else}
					<ul class="divide-y divide-gray-100">
						{#each deliveries as delivery (delivery.id)}
							{@const status = DELIVERY_STATUS[delivery.status]}
							<li class="py-2">
								<div class="flex flex-wrap items-center gap-2 text-xs">
									<span class={['rounded-full px-2 py-0.5 font-medium', status.class]}>
										{status.label}
									</span>
									<span class="text-gray-800">{eventLabel(delivery.event)}</span>
									{#if !delivery.interview_id}
										<span class="text-gray-500">(test)</span>
									{/if}
									<span class="text-gray-500" title={formatDateFull(delivery.created_at)}>
										{formatRelative(delivery.created_at)}
									</span>
									{#if outcome(delivery)}
										<span class="truncate text-gray-500" title={outcome(delivery)}>
											· {outcome(delivery)}
										</span>
									{/if}
									{#if delivery.attempts > 1}
										<span class="text-gray-500">· {delivery.attempts} attempts</span>
									{/if}
									<span class="ml-auto flex gap-2">
										{#if editable && delivery.status === 'failed'}
											<button
												type="button"
												onclick={() => retry(delivery)}
												class="text-primary underline underline-offset-2 hover:no-underline"
											>
												Retry
											</button>
										{/if}
										<button
											type="button"
											onclick={() =>
												(openPayload = openPayload === delivery.id ? null : delivery.id)}
											aria-expanded={openPayload === delivery.id}
											class="text-gray-600 underline underline-offset-2 hover:no-underline"
										>
											Payload
										</button>
									</span>
								</div>
								{#if openPayload === delivery.id}
									<pre
										class="mt-2 max-h-64 overflow-auto rounded bg-gray-50 p-2 text-[11px] leading-snug text-gray-800">{JSON.stringify(
											delivery.payload,
											null,
											2
										)}</pre>
								{/if}
							</li>
						{/each}
					</ul>
					<div class="mt-2 flex items-center justify-between text-xs">
						<button
							type="button"
							onclick={() => loadDeliveries()}
							disabled={loading}
							class="text-gray-600 underline underline-offset-2 hover:no-underline disabled:opacity-50"
						>
							Refresh
						</button>
						{#if deliveries.length < total}
							<button
								type="button"
								onclick={() => loadDeliveries(deliveries.length)}
								disabled={loading}
								class="text-gray-600 underline underline-offset-2 hover:no-underline disabled:opacity-50"
							>
								Show older ({total - deliveries.length})
							</button>
						{/if}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>
