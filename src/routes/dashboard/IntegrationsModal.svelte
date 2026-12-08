<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';

	import { page } from '$app/state';
	import {
		type ApiKeyPublic,
		type FolderWithProjectsPublic,
		Integrations,
		type WebhookEndpointPublic
	} from '$lib/api';
	import DashboardModal from '$lib/components/DashboardModal.svelte';
	import ApiKeyFormModal from '$lib/components/integrations/ApiKeyFormModal.svelte';
	import SecretModal from '$lib/components/integrations/SecretModal.svelte';
	import WebhookCard from '$lib/components/integrations/WebhookCard.svelte';
	import WebhookFormModal from '$lib/components/integrations/WebhookFormModal.svelte';
	import PreviewBadge from '$lib/components/PreviewBadge.svelte';
	import { scopeLabel } from '$lib/integrations';
	import { formatDateFull, formatDay, formatRelative } from '$lib/utils/datetime';
	import { toastApiError } from '$lib/utils/toast';

	interface Props {
		folder: FolderWithProjectsPublic;
		onClose: () => void;
	}

	let { folder, onClose }: Props = $props();

	let keys: ApiKeyPublic[] = $state([]);
	let endpoints: WebhookEndpointPublic[] = $state([]);
	let loaded = $state(false);
	let revoking: string | null = $state(null);

	type Dialog =
		| { kind: 'new-key' }
		| { kind: 'webhook'; endpoint?: WebhookEndpointPublic }
		| { kind: 'secret'; title: string; description: string; value: string };
	let dialog = $state.raw<Dialog | null>(null);

	let apiBase = $derived(`${page.url.origin}/api/v1`);
	let active = $derived(keys.filter((k) => !k.revoked_at));
	let revoked = $derived(keys.filter((k) => k.revoked_at));
	let folderWide = $derived(endpoints.filter((e) => e.project_ids == null));
	let perProject = $derived(endpoints.filter((e) => e.project_ids != null));

	onMount(async () => {
		const folder_id = folder.id;
		const [keysRes, hooksRes] = await Promise.all([
			Integrations.getApiKeys({ path: { folder_id } }),
			Integrations.getWebhooks({ path: { folder_id } })
		]);
		if (keysRes.error || hooksRes.error) {
			toastApiError(keysRes.error ?? hooksRes.error, 'Failed to load the integrations');
			return;
		}
		keys = keysRes.data ?? [];
		endpoints = hooksRes.data ?? [];
		loaded = true;
	});

	function projectTitles(ids: string[]): string {
		return ids
			.map((id) => folder.projects?.find((p) => p.id === id)?.title ?? 'a removed project')
			.join(', ');
	}

	function isExpired(key: ApiKeyPublic): boolean {
		return !!key.expires_at && new Date(key.expires_at) < new Date();
	}

	async function revoke(key: ApiKeyPublic) {
		const { data, error } = await Integrations.revokeApiKey({
			path: { folder_id: folder.id, key_id: key.id },
			body: {}
		});
		revoking = null;
		if (error || !data) {
			toastApiError(error, 'Failed to revoke the key');
			return;
		}
		keys = keys.map((k) => (k.id === data.id ? data : k));
		toast.success(`Revoked ${key.name}`);
	}

	function replaceEndpoint(next: WebhookEndpointPublic) {
		endpoints = endpoints.some((e) => e.id === next.id)
			? endpoints.map((e) => (e.id === next.id ? next : e))
			: [...endpoints, next];
	}
</script>

<DashboardModal
	title="Integrations"
	wide
	submitLabel="Done"
	cancelLabel={null}
	onSubmit={onClose}
	{onClose}
>
	{#snippet description()}
		Connect partners' systems to the interviews in "<span class="font-semibold text-gray-700">
			{folder.title}
		</span>": API keys to read them, and webhooks to hear when they start and end. <PreviewBadge />
	{/snippet}

	{#if !loaded}
		<p class="text-sm text-gray-500">Loading…</p>
	{:else}
		<section>
			<div class="flex items-center justify-between">
				<h3 class="text-sm font-semibold text-gray-900">API keys</h3>
				<button
					type="button"
					onclick={() => (dialog = { kind: 'new-key' })}
					class="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
				>
					<i class="fa-solid fa-plus mr-1"></i> New key
				</button>
			</div>
			<p class="mt-1 text-xs text-gray-500">
				For the partner API at <code class="rounded bg-gray-100 px-1">{apiBase}</code>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the backend's API reference, not a route -->
				(<a href="{apiBase}/docs" target="_blank" rel="noopener" class="text-primary underline">
					reference
				</a>). A key reads every project in this folder.
			</p>

			{#if active.length === 0}
				<p class="mt-3 text-sm text-gray-500">No keys yet.</p>
			{:else}
				<ul class="mt-3 divide-y divide-gray-100 rounded-md border border-gray-200">
					{#each active as key (key.id)}
						<li class="px-3 py-2">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-sm font-medium text-gray-900">{key.name}</span>
								<code class="text-xs text-gray-500">{key.prefix}…</code>
								{#if isExpired(key)}
									<span class="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700">
										Expired
									</span>
								{/if}
								<span class="ml-auto">
									{#if revoking === key.id}
										<span class="text-xs text-red-800">Revoke? It stops working at once.</span>
										<button
											type="button"
											onclick={() => (revoking = null)}
											class="ml-1 text-xs text-gray-600 underline"
										>
											Keep
										</button>
										<button
											type="button"
											onclick={() => revoke(key)}
											class="ml-1 text-xs font-medium text-red-700 underline"
										>
											Revoke
										</button>
									{:else}
										<button
											type="button"
											onclick={() => (revoking = key.id)}
											class="text-xs text-gray-500 hover:text-red-700 hover:underline"
										>
											Revoke
										</button>
									{/if}
								</span>
							</div>
							<p class="mt-0.5 text-xs text-gray-500">
								{key.scopes.map(scopeLabel).join(' + ')}
								· created {formatDay(key.created_at, 'medium')}
								·
								<span title={formatDateFull(key.last_used_at)}>
									{key.last_used_at ? `used ${formatRelative(key.last_used_at)}` : 'never used'}
								</span>
								· {key.expires_at
									? `${isExpired(key) ? 'expired' : 'expires'} ${formatDay(key.expires_at, 'medium')}`
									: 'never expires'}
							</p>
						</li>
					{/each}
				</ul>
			{/if}
			{#if revoked.length > 0}
				<details class="mt-2 text-xs text-gray-500">
					<summary class="cursor-pointer">{revoked.length} revoked</summary>
					<ul class="mt-1 space-y-0.5 pl-4">
						{#each revoked as key (key.id)}
							<li>
								{key.name} <code>{key.prefix}…</code> · revoked {formatDay(
									key.revoked_at,
									'medium'
								)}
								{#if key.revoked_reason}({key.revoked_reason}){/if}
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</section>

		<section class="border-t border-gray-100 pt-4">
			<div class="flex items-center justify-between">
				<h3 class="text-sm font-semibold text-gray-900">Webhooks for the whole folder</h3>
				<button
					type="button"
					onclick={() => (dialog = { kind: 'webhook' })}
					class="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
				>
					<i class="fa-solid fa-plus mr-1"></i> Add webhook
				</button>
			</div>
			<p class="mt-1 text-xs text-gray-500">
				These report on every project in the folder, including ones added later. A webhook for one
				project is set up in that project's settings.
			</p>
			<div class="mt-3 space-y-3">
				{#each folderWide as endpoint (endpoint.id)}
					<WebhookCard
						{endpoint}
						folderId={folder.id}
						onChanged={replaceEndpoint}
						onDeleted={() => (endpoints = endpoints.filter((e) => e.id !== endpoint.id))}
						onEdit={() => (dialog = { kind: 'webhook', endpoint })}
					/>
				{:else}
					<p class="text-sm text-gray-500">None.</p>
				{/each}
				{#each perProject as endpoint (endpoint.id)}
					<WebhookCard {endpoint} folderId={folder.id} editable={false}>
						{#snippet note()}
							Reports on {projectTitles(endpoint.project_ids ?? [])}; changed in
							{(endpoint.project_ids?.length ?? 0) === 1 ? 'its' : 'their'} project settings.
						{/snippet}
					</WebhookCard>
				{/each}
			</div>
		</section>
	{/if}
</DashboardModal>

{#if dialog?.kind === 'new-key'}
	<ApiKeyFormModal
		folderId={folder.id}
		onCreated={(created) => {
			const { key, ...rest } = created;
			keys = [...keys, rest];
			dialog = {
				kind: 'secret',
				title: `API key: ${created.name}`,
				description:
					'Give it to the partner, who sends it as "Authorization: Bearer <key>". Anyone holding it can read what its scopes allow.',
				value: key
			};
		}}
		onClose={() => (dialog = null)}
	/>
{:else if dialog?.kind === 'webhook'}
	<WebhookFormModal
		folderId={folder.id}
		endpoint={dialog.endpoint}
		projectIds={null}
		onSaved={(saved) => {
			replaceEndpoint(saved);
			dialog =
				'secret' in saved
					? {
							kind: 'secret',
							title: 'Webhook signing secret',
							description:
								'Give it to the partner: every delivery carries an X-AInterviewer-Signature made with it, which they check to know the request came from us.',
							value: saved.secret
						}
					: null;
		}}
		onClose={() => (dialog = null)}
	/>
{:else if dialog?.kind === 'secret'}
	<SecretModal
		title={dialog.title}
		description={dialog.description}
		value={dialog.value}
		onClose={() => (dialog = null)}
	/>
{/if}
