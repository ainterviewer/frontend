<script lang="ts">
	import { page } from '$app/state';

	import type { PageData } from './$types';
	import Consent from './Consent.svelte';

	let { data }: { data: PageData } = $props();
</script>

<!-- SvelteKit reuses this page when the header switches projects: a new
     project or language gets a new editor, with its own content session. -->
{#key `${page.params.project_id}-${page.params.lang}`}
	<Consent
		initialData={data.consent}
		initialErrors={data.docErrors}
		availableLanguages={data.available_languages}
		projectName={data.project_name}
	/>
{/key}
