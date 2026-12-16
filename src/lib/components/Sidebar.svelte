<script lang="ts">
	import { page } from '$app/state';
	import type { ContentStatus } from '$lib/api/types.gen';
	import { type LivePart, sessionErrors } from '$lib/collab/contentSession.svelte';
	import { type SidebarItem } from '$lib/config/sidebar';
	import { invalidParts, pageName, partErrors, skippedNote } from '$lib/content/invalidParts';
	import { getDashboardLive, hasDashboardLive } from '$lib/dashboardLive.svelte';
	import { hasPreview } from '$lib/preview';
	import { sidebar } from '$lib/sidebar.svelte';
	import { parseProjectRoute } from '$lib/utils/urls';
	import { newsworthyVersion, whatsNew } from '$lib/whatsNew.svelte';

	import HoverInfo from './HoverInfo.svelte';
	import PreviewBadge from './PreviewBadge.svelte';

	let { items }: { items: SidebarItem[] } = $props();
	let collapsed = $derived(sidebar.collapsed);
	let expanded = $derived(!collapsed);

	let user = $derived(page.data.user);
	let docsUrl = $derived(page.data.instance?.docs_url);
	let isAdmin = $derived(user?.scope === 'admin');

	function canShow(item: SidebarItem) {
		if (item.requiresAdmin && !isAdmin) return false;
		if (item.previewFeature && !hasPreview(user, item.previewFeature)) return false;
		return true;
	}

	// The items this user sees. Hiding one (a preview feature, an admin page)
	// can leave the separators either side of it touching, or one at an end:
	// a separator only shows between two groups that are both there.
	let visibleItems = $derived.by(() => {
		const shown: SidebarItem[] = [];
		for (const item of items) {
			if (!canShow(item)) continue;
			const isSeparator = item.type === 'separator';
			if (isSeparator && (shown.length === 0 || shown.at(-1)?.type === 'separator')) continue;
			shown.push(item);
		}
		if (shown.at(-1)?.type === 'separator') shown.pop();
		return shown;
	});

	// Extract projectId from the current URL
	let { projectId, languageCode } = $derived(parseProjectRoute(page.url.pathname));

	// The project's invalid parts: as the project layout's load had them, on
	// every navigation, and as the parts with a session in this tab know them
	// since (an editor open, or left a moment ago and still saving).
	let status = $derived(page.data.contentStatus as ContentStatus | null | undefined);
	let live = $derived(projectId ? sessionErrors(projectId) : {});
	let invalid = $derived<LivePart[]>(projectId ? invalidParts(status, live) : []);
	// Parts whose only errors are of what the draft is saved without: they
	// can be tried, but not published.
	let unwritten = $derived<LivePart[]>(
		projectId
			? (Object.entries(partErrors(status, live)) as [LivePart, unknown[]][])
					.filter(([part, errors]) => errors.length > 0 && !invalid.includes(part))
					.map(([part]) => part)
			: []
	);

	function invalidNote(part: LivePart) {
		return `The ${pageName(part)} has problems. Until they are fixed, the interview can't be tried, shared or published.`;
	}

	function getResolvedHref(href?: string) {
		if (!href) return undefined;

		let resolvedHref = href;

		if (projectId && resolvedHref.includes('{projectId}')) {
			resolvedHref = resolvedHref.replace('{projectId}', projectId);
		}
		if (languageCode && resolvedHref.includes('{languageCode}')) {
			resolvedHref = resolvedHref.replace('{languageCode}', languageCode);
		}

		return resolvedHref;
	}

	function getActiveHref(itemList: SidebarItem[], pathname: string) {
		let bestMatch: string | undefined;
		let maxLen = -1;
		const normalizedPath = pathname.replace(/\/$/, '') || '/';

		function traverse(list: SidebarItem[]) {
			for (const item of list) {
				if (!canShow(item)) continue;
				if (item.href) {
					const resolved = getResolvedHref(item.href);
					if (resolved) {
						const normalizedResolved = resolved.replace(/\/$/, '') || '/';

						const isMatch =
							normalizedPath === normalizedResolved ||
							(normalizedResolved === '/' && normalizedPath !== '/') ||
							normalizedPath.startsWith(normalizedResolved + '/');

						if (isMatch) {
							if (normalizedResolved.length > maxLen) {
								maxLen = normalizedResolved.length;
								bestMatch = item.href;
							}
						}
					}
				}
				if (item.children) {
					traverse(item.children);
				}
			}
		}

		traverse(itemList);
		return bestMatch;
	}

	// Matched over what this user sees, so a hidden item can't win the match
	// and leave nothing visible highlighted.
	let activeItemHref = $derived(getActiveHref(items, page.url.pathname));

	function isActive(href?: string) {
		return !!href && href === activeItemHref;
	}

	let platformVersion = $derived(page.data.platformVersion);
	// The polled list where the dashboard layout provides one, so the version
	// link opens on the same release the header's dot is about. The load's
	// otherwise (a sidebar rendered on its own, as in tests).
	const dashboardLive = hasDashboardLive() ? getDashboardLive() : null;
	let releases = $derived(dashboardLive ? dashboardLive.releases : page.data.releases);
</script>

<div
	id="sidebar"
	class={[
		'fixed top-0 left-0 z-900 h-full overflow-visible bg-dark px-0 pt-25 pb-18 transition-all duration-500',
		collapsed ? 'w-[70px]' : 'w-sidebar-expanded'
	].join(' ')}
>
	<button
		onclick={() => sidebar.toggle()}
		class="absolute top-[50%] right-0 z-99 flex h-8 w-8 translate-x-1/2 items-center justify-center rounded-full bg-white text-primary transition-transform hover:scale-110"
		aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
	>
		<i class={collapsed ? 'fa-solid fa-chevron-right' : 'fa-solid fa-chevron-left'}></i>
	</button>

	<div class="h-full scrollbar-dark overflow-x-hidden overflow-y-auto pb-12">
		<ul class="m-0 list-none p-0">
			{#each visibleItems as item (item.label || item.href || item)}
				{#if item.type === 'separator'}
					<hr
						class={item.separatorClass ?? 'mx-auto my-2.5 w-[90%] border-0 border-t border-primary'}
					/>
				{:else}
					{@render listItem(item)}
				{/if}
			{/each}
		</ul>
	</div>

	{#if docsUrl}
		<div
			class="group absolute bottom-6 left-0 w-full overflow-visible px-4 py-2 text-center text-xs text-light/60"
		>
			<HoverInfo text="Documentation" sideOffset={12} asChild>
				{#snippet children({ props })}
					<a {...props} class="pt-1" href={docsUrl} target="_blank" aria-label="Documentation">
						<span
							data-tour="documentation"
							class="fa-regular fa-question-circle text-2xl text-gray-300 hover:text-gray-100"
						></span>
					</a>
				{/snippet}
			</HoverInfo>
		</div>
	{/if}

	{#if platformVersion}
		<div
			class="absolute bottom-0 left-0 w-full overflow-visible px-4 py-2 text-center text-xs text-light/60"
		>
			<HoverInfo
				side="top"
				contentClass="max-w-none text-left whitespace-nowrap select-text"
				asChild
			>
				{#snippet children({ props })}
					<button
						{...props}
						data-tour="platform-version"
						type="button"
						onclick={() => whatsNew.open(newsworthyVersion(releases))}
						class="cursor-pointer border-none bg-transparent p-0 font-normal whitespace-nowrap text-light/60 hover:text-light"
					>
						{collapsed
							? platformVersion.platform_version?.slice(2)
							: `v${platformVersion.platform_version}`}
					</button>
				{/snippet}
				{#snippet content()}
					<div><strong>Platform:</strong> {platformVersion.platform_version}</div>
					<div>
						<strong>Core lib:</strong>
						{platformVersion.core_lib} ({platformVersion.git?.core_lib})
					</div>
					<div>
						<strong>Backend:</strong>
						{platformVersion.backend} ({platformVersion.git?.backend})
					</div>
					<div>
						<strong>Frontend:</strong>
						{platformVersion.frontend} ({platformVersion.git?.frontend})
					</div>
					{#if platformVersion.build_time}
						<div><strong>Built:</strong> {platformVersion.build_time}</div>
					{/if}
				{/snippet}
			</HoverInfo>
		</div>
	{/if}
</div>

{#snippet listItem(item: SidebarItem, level = 0, isLast = false, underPreview = false)}
	{@const active = isActive(item.href)}
	{@const visibleChildren = item.children?.filter(canShow) ?? []}
	{@const hasChildren = visibleChildren.length > 0}

	<li
		data-tour={item.dataTour}
		class={['w-full leading-loose', hasChildren && 'group main'].join(' ')}
	>
		<a
			{...item.href && { href: getResolvedHref(item.href) }}
			class={[
				'peer relative flex min-h-[2em] w-full items-center whitespace-nowrap text-light no-underline select-none',
				item.href && 'hover:bg-light hover:text-dark',
				active && 'active'
			].join(' ')}
		>
			{#if item.icon}
				<!-- Indent rail: carries the tree guide line, stretched to the full row height so
				     the line runs unbroken between siblings. -->
				<span
					class={[
						'icon flex flex-none items-center self-stretch transition-all duration-500',
						level === 0
							? 'ml-6'
							: collapsed
								? 'ml-6 border-l pl-2' +
									(isLast
										? ' [border-image:linear-gradient(to_bottom,#fff_60%,transparent_40%)_1_100%]'
										: '')
								: 'ml-9 border-l pl-5' +
									(isLast
										? ' [border-image:linear-gradient(to_bottom,#fff_60%,transparent_40%)_1_100%]'
										: '')
					].join(' ')}
				>
					<!-- Fixed-width glyph cell: wide icons centre inside it instead of pushing the
					     label right, so every label in a level starts at the same x. -->
					<span class={['flex-none text-center', collapsed && level > 0 ? 'w-4' : 'w-6'].join(' ')}>
						<span class="relative inline-block leading-none">
							<i class={[item.icon, collapsed && level > 0 && 'text-xs'].filter(Boolean).join(' ')}
							></i>
							{#if item.contentPart && invalid.includes(item.contentPart)}
								<!-- On the icon, so it shows collapsed too; outlined in the
								     sidebar's colour to stand off the glyph under it. -->
								<i
									class="fas fa-triangle-exclamation absolute -right-1 -bottom-1 text-[0.55rem] text-red-400 drop-shadow-[0_0_1.5px_var(--color-dark)]"
									title={invalidNote(item.contentPart)}
									aria-label={invalidNote(item.contentPart)}
									role="img"
								></i>
							{:else if item.contentPart && unwritten.includes(item.contentPart)}
								<i
									class="fas fa-circle-exclamation absolute -right-1 -bottom-1 text-[0.55rem] text-amber-400 drop-shadow-[0_0_1.5px_var(--color-dark)]"
									title={skippedNote(item.contentPart)}
									aria-label={skippedNote(item.contentPart)}
									role="img"
								></i>
							{/if}
						</span>
					</span>
				</span>
			{/if}
			{#if item.label}
				<span
					class={[
						'item pl-1',
						expanded ? 'block' : 'hidden',
						active && "font-bold after:ml-2 after:content-['<']"
					].join(' ')}
				>
					{item.label}{#if item.previewFeature && !underPreview}<PreviewBadge
							compact
							class="ml-2"
						/>{/if}
				</span>
			{/if}
		</a>

		{#if hasChildren}
			<ul class="m-0 list-none p-0">
				{#each visibleChildren as child, i (child.label || child.href || child)}
					{@render listItem(
						child,
						level + 1,
						i === visibleChildren.length - 1,
						underPreview || !!item.previewFeature
					)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}
