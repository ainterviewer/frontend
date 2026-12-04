import '/src/app.css';

import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { projectSidebarItems } from '$lib/config/sidebar';

import Sidebar from './Sidebar.svelte';

vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/dashboard/projects/1/EN/setup/guide'), data: {} }
}));

test.each([16, 20, 24])('the active Interview Guide label and arrow fit at %ipx', async (size) => {
	const root = document.documentElement;
	const previousSize = root.style.fontSize;
	root.style.fontSize = `${size}px`;
	try {
		const { container } = await render(Sidebar, { items: projectSidebarItems });
		await document.fonts.ready;
		if (size === 16) {
			expect(container.querySelector('#sidebar')!.getBoundingClientRect().width).toBe(250);
		}
		const link = container.querySelector<HTMLAnchorElement>('a.active')!;
		const label = link.querySelector<HTMLElement>('.item')!;
		expect(label.textContent).toBe('Interview Guide');
		expect(getComputedStyle(label, '::after').content).toBe('"<"');
		expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
			link.getBoundingClientRect().right
		);
	} finally {
		root.style.fontSize = previousSize;
	}
});
