<script lang="ts">
	import { toast } from 'svelte-sonner';

	import DashboardModal from '$lib/components/DashboardModal.svelte';

	interface Props {
		title: string;
		/** What the value is and where it goes. */
		description: string;
		/** Shown this once: the API stores only a hash, or keeps it from reads. */
		value: string;
		onClose: () => void;
	}

	let { title, description, value, onClose }: Props = $props();

	let copied = $state(false);
	// Closing without copying asks once; closing again means it.
	let warned = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			toast.success('Copied');
		} catch {
			toast.error('Could not copy. Select the text and copy it instead.');
		}
	}

	function close() {
		if (!copied && !warned) {
			warned = true;
			return;
		}
		onClose();
	}
</script>

<DashboardModal
	wide
	{title}
	{description}
	submitLabel="Done"
	cancelLabel={null}
	onSubmit={close}
	onClose={close}
>
	<div class="flex gap-2">
		<input
			readonly
			{value}
			aria-label={title}
			class="box-border h-10 min-w-0 flex-1 rounded-md border border-gray-300 bg-gray-50 px-3 font-mono text-sm"
			onfocus={(e) => e.currentTarget.select()}
		/>
		<button
			type="button"
			onclick={copy}
			class="flex shrink-0 items-center gap-2 rounded-md bg-white px-3 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
		>
			<i class={['fa-solid', copied ? 'fa-check text-green-600' : 'fa-copy']}></i>
			{copied ? 'Copied' : 'Copy'}
		</button>
	</div>
	<p class="text-sm text-amber-800">
		<i class="fa-solid fa-triangle-exclamation mr-1"></i>
		This is the only time it is shown. Store it somewhere safe now.
	</p>
	{#if warned && !copied}
		<p class="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
			You have not copied it. Once closed, it cannot be shown again; you would have to make a new
			one. Press Done again to close anyway.
		</p>
	{/if}
</DashboardModal>
