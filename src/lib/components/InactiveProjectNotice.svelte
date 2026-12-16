<script lang="ts">
	import { resolve } from '$app/paths';

	/**
	 * Said where a project's links are handed out, while the project is
	 * inactive: the backend refuses every new distributed interview then
	 * (`not_distributable`), so the links would only show respondents a "not
	 * open" screen. `consequence` is what that means on the page at hand.
	 */
	let { projectId, lang, consequence }: { projectId: string; lang: string; consequence: string } =
		$props();
</script>

<div
	class="mb-6 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
	role="status"
>
	<i class="fa-solid fa-circle-pause mt-0.5"></i>
	<p>
		<span class="font-semibold">This project is inactive.</span>
		{consequence}
		<a
			class="font-medium underline"
			href={resolve('/dashboard/projects/[project_id]/[lang]/settings', {
				project_id: projectId,
				lang
			})}
		>
			Make it active in the settings
		</a>.
	</p>
</div>
