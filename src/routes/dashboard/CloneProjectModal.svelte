<script lang="ts">
	import { type ProjectPublic, Projects } from '$lib/api';
	import DashboardModal, { inputClass, labelClass } from '$lib/components/DashboardModal.svelte';
	import { toastApiError } from '$lib/utils/toast';

	let {
		projectId,
		sourceTitle,
		versionId,
		onCloned,
		onClose
	}: {
		projectId: string;
		sourceTitle?: string;
		versionId?: string;
		onCloned: (project: ProjectPublic) => void;
		onClose: () => void;
	} = $props();

	let title = $derived(sourceTitle ? `${sourceTitle} (Copy)` : '');
	let takenTitle = $state<string | null>(null);
	let titleTaken = $derived(title.trim() === takenTitle);

	async function clone() {
		const requestedTitle = title.trim();
		const { data, error, response } = await Projects.cloneProject({
			path: { project_id: projectId },
			body: { title: requestedTitle, version_id: versionId }
		});
		if (response?.status === 409) {
			takenTitle = requestedTitle;
			return;
		}
		if (error || !data) {
			toastApiError(error, 'Failed to clone project');
			return;
		}
		onClose();
		onCloned(data);
	}
</script>

<DashboardModal
	title="Clone project"
	submitLabel="Create copy"
	canSubmit={!!title.trim() && !titleTaken}
	onSubmit={clone}
	{onClose}
>
	<div>
		<label class={labelClass} for="clone-title">New project title</label>
		<input
			id="clone-title"
			type="text"
			class={inputClass}
			bind:value={title}
			aria-invalid={titleTaken}
			aria-describedby={titleTaken ? 'clone-title-error' : undefined}
			required
		/>
		{#if titleTaken}
			<p id="clone-title-error" role="alert" class="mt-1 text-sm text-red-600">
				A project with this title already exists in this folder.
			</p>
		{/if}
	</div>
</DashboardModal>
