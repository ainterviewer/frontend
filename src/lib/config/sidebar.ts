import type { PreviewFeature } from '$lib/api/types.gen';
import type { LivePart } from '$lib/collab/contentSession.svelte';

export type SidebarItem = {
	label?: string;
	href?: string;
	icon?: string;
	children?: SidebarItem[];
	type?: 'link' | 'separator';
	requiresAdmin?: boolean;
	project_id?: string;
	/** Shown only to users with this preview feature, or with a list, any of them. */
	previewFeature?: PreviewFeature | PreviewFeature[];
	dataTour?: string;
	/** The co-edited part the page edits: marked while it is invalid. */
	contentPart?: LivePart;
	/** Tailwind classes for a separator; replaces the default line style. */
	separatorClass?: string;
};

export const dashedSeparator =
	'mx-auto my-1.5 w-[80%] border-0 border-t border-dashed border-primary';

export const mainSidebarItems: SidebarItem[] = [
	{
		label: 'Home',
		href: '/dashboard',
		icon: 'fas fa-house',
		dataTour: 'sidebar-home'
	},
	{ type: 'separator' },
	{
		label: 'Experiments',
		href: '/dashboard/experiments',
		icon: 'fa-solid fa-vials',
		dataTour: 'sidebar-experiments'
	},
	{
		// Questions respondents reported and answers the safety check flagged,
		// across every project the user collaborates on. The admin entry below
		// is the platform's review of the same flags, on its own track.
		label: 'Flagged',
		href: '/dashboard/reports',
		icon: 'fas fa-flag',
		dataTour: 'sidebar-flagged'
	},
	{ type: 'separator', requiresAdmin: true },
	{
		label: 'Admin',
		icon: 'fas fa-user-shield',
		requiresAdmin: true,
		children: [
			{
				label: 'Overview',
				href: '/dashboard/admin/overview',
				icon: 'fas fa-chart-line'
			},
			{
				label: 'Access Requests',
				href: '/dashboard/admin/access-requests',
				icon: 'fas fa-user-plus'
			},
			{
				label: 'Invitations',
				href: '/dashboard/admin/invitations',
				icon: 'fas fa-envelope-open-text'
			},
			{
				label: 'Users',
				href: '/dashboard/admin/users',
				icon: 'fas fa-users'
			},
			{
				label: 'Flagged',
				href: '/dashboard/admin/reports',
				icon: 'fas fa-flag'
			},
			{
				label: 'AWS',
				href: '/dashboard/admin/aws',
				icon: 'fas fa-server'
			}
		]
	}
];

export const projectSidebarItems: SidebarItem[] = [
	{
		label: 'Home',
		href: '/dashboard',
		icon: 'fas fa-house'
	},
	{ type: 'separator' },
	{
		label: 'Setup',
		href: '/dashboard/projects/{projectId}/{languageCode}/setup',
		icon: 'fas fa-file-lines',
		dataTour: 'setup',
		children: [
			{
				label: 'Consent',
				href: '/dashboard/projects/{projectId}/{languageCode}/setup/consent',
				icon: 'fas fa-file-signature',
				contentPart: 'consent'
			},
			{
				label: 'Welcome',
				href: '/dashboard/projects/{projectId}/{languageCode}/setup/welcome',
				icon: 'fas fa-handshake',
				contentPart: 'welcome'
			},
			{
				label: 'Interview Guide',
				href: '/dashboard/projects/{projectId}/{languageCode}/setup/guide',
				icon: 'fas fa-clipboard-question',
				contentPart: 'guide'
			}
		]
	},
	{
		label: 'Agents',
		href: '/dashboard/projects/{projectId}/{languageCode}/agents',
		icon: 'fas fa-people-group',
		dataTour: 'agents'
	},
	{
		label: 'Pilot Interviews',
		// href: '/dashboard/projects/{projectId}/{languageCode}/tests',
		dataTour: 'pilot-interviews',
		icon: 'fas fa-flask-vial',
		children: [
			{
				label: 'Simulations',
				href: '/dashboard/projects/{projectId}/{languageCode}/tests/simulations',
				icon: 'fas fa-microchip'
			},
			{
				label: 'Test Results',
				href: '/dashboard/projects/{projectId}/{languageCode}/tests/results',
				icon: 'fas fa-comment'
			}
		]
	},
	{ type: 'separator', separatorClass: dashedSeparator },
	{
		label: 'Distribute',
		href: '/dashboard/projects/{projectId}/{languageCode}/distribution',
		icon: 'fas fa-envelopes-bulk',
		dataTour: 'distribute',
		children: [
			{
				label: 'Participants',
				href: '/dashboard/projects/{projectId}/{languageCode}/distribution/participants',
				icon: 'fa-solid fa-person-circle-question',
				previewFeature: 'participants'
			},
			{
				label: 'Email',
				href: '/dashboard/projects/{projectId}/{languageCode}/distribution/email',
				icon: 'fa-solid fa-envelope-open-text',
				previewFeature: 'participants'
			},
			{
				label: 'Monitor',
				href: '/dashboard/projects/{projectId}/{languageCode}/distribution/monitor',
				icon: 'fa-solid fa-tower-cell'
			}
		]
	},
	{
		label: 'Interview Data',
		href: '/dashboard/projects/{projectId}/{languageCode}/interviews',
		icon: 'fas fa-comments',
		dataTour: 'interview-data'
	},
	{ type: 'separator', separatorClass: dashedSeparator },
	{
		label: 'Analysis',
		href: '/dashboard/projects/{projectId}/{languageCode}/analysis',
		icon: 'fas fa-chart-pie',
		previewFeature: ['codebook', 'report'],
		dataTour: 'analysis',
		children: [
			{
				// First: the sample is who every view below counts over.
				label: 'Samples',
				href: '/dashboard/projects/{projectId}/{languageCode}/analysis/samples',
				icon: 'fas fa-users',
				previewFeature: ['codebook', 'report']
			},
			{
				label: 'Explore',
				href: '/dashboard/projects/{projectId}/{languageCode}/analysis/explore',
				icon: 'fas fa-compass',
				previewFeature: 'codebook'
			},
			{
				label: 'Codebook',
				href: '/dashboard/projects/{projectId}/{languageCode}/analysis/codebook',
				icon: 'fas fa-sitemap',
				previewFeature: 'codebook'
			},
			{
				label: 'Coding',
				href: '/dashboard/projects/{projectId}/{languageCode}/analysis/coding',
				icon: 'fas fa-tags',
				previewFeature: 'codebook'
			},
			{
				label: 'Report',
				href: '/dashboard/projects/{projectId}/{languageCode}/analysis/report',
				icon: 'fas fa-magnifying-glass-chart',
				previewFeature: 'report'
			}
		]
	},
	{ type: 'separator', separatorClass: dashedSeparator },
	{
		label: 'Settings',
		href: '/dashboard/projects/{projectId}/{languageCode}/settings',
		icon: 'fas fa-gears',
		dataTour: 'settings'
	}
];
