import '/src/app.css';

import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { newQuestion, newSection } from '$lib/guide/normalize';
import type { LocalConditionBlock } from '$lib/guide/types';

import InterviewGuideFlow from './InterviewGuideFlow.svelte';

function nodesAreInView(...ids: string[]) {
	const pane = document.querySelector('.svelte-flow__pane')?.getBoundingClientRect();
	const panel = document.querySelector('aside:not([hidden])')?.getBoundingClientRect();
	// A details panel floating over the canvas hides what is beneath it.
	const covered = pane && panel && panel.top < pane.bottom && panel.left > pane.left;
	const canvas = pane && covered ? { ...pane.toJSON(), right: panel.left } : pane;
	return ids.every((id) => {
		const node = document
			.querySelector(`.svelte-flow__node[data-id="${id}"]`)
			?.getBoundingClientRect();
		return (
			canvas &&
			node &&
			node.left >= canvas.left &&
			node.right <= canvas.right &&
			node.top >= canvas.top &&
			node.bottom <= canvas.bottom
		);
	});
}

test('links every source section of a compound rule to its owning section', async () => {
	await page.viewport(1280, 900);
	const sectionTitle = 'Participant age and experience with the interview process';
	const sections = [
		newSection(),
		{ ...newSection(), description: { en: sectionTitle } },
		newSection()
	];
	const role = { ...newQuestion(), main_question: { en: 'What is your role?' } };
	const age = { ...newQuestion(), main_question: { en: 'How old are you?' } };
	const decision = { ...newQuestion(), main_question: { en: 'Who makes the final decision?' } };
	const checks: LocalConditionBlock[] = [
		{
			question_context: { sectionId: sections[0].id, questionId: role.id, part: 'main' },
			evaluation: [{ trigger_value: 'Researcher' }],
			negated: true,
			combine_next: 'OR'
		},
		{
			question_context: { sectionId: sections[1].id, questionId: age.id, part: 'main' },
			evaluation: [{ trigger_value: 18, comparison_operator: '<=' }]
		}
	];
	decision.conditions = [
		{ id: 'compound', action: 'skip_question', blocks: checks },
		{ id: 'end', action: 'end_interview', blocks: [{ ...checks[0], combine_next: null }] }
	];

	await render(InterviewGuideFlow, {
		sections,
		questions: {
			[sections[0].id]: [role],
			[sections[1].id]: [age],
			[sections[2].id]: [decision]
		},
		languages: ['en']
	});

	await expect
		.poll(() => document.querySelectorAll('.svelte-flow__edge[data-id^="dependency-"]').length)
		.toBe(2);
	await expect
		.poll(() =>
			document.querySelector('[data-id="continue-compound"] .svelte-flow__edge-path[marker-end]')
		)
		.not.toBeNull();
	const dependency = document.querySelector(
		`[data-id="dependency-${role.id}-before-${decision.id}"]`
	);
	if (!dependency) throw new Error('Expected the dependency line to be rendered');
	expect(nodesAreInView('outro')).toBe(false);
	dependency.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	await expect
		.poll(() => nodesAreInView(role.id, age.id, decision.id, 'rule-compound', 'outro'))
		.toBe(true);
	const details = page.getByRole('complementary');
	await expect.element(details.getByText('How old are you?')).toBeVisible();
	await expect.element(details.getByText(/Q3.1 · End interview/)).toBeVisible();
	const canvas = page.getByRole('group', { name: 'Flow diagram' });
	const canvasBounds = canvas.element().getBoundingClientRect();
	const sidebarBounds = details.element().getBoundingClientRect();
	const minimapBounds = document.querySelector('.svelte-flow__minimap')!.getBoundingClientRect();
	// The panel floats over the canvas, clear of the minimap in its bottom-right corner.
	expect(sidebarBounds.top).toBeGreaterThan(canvasBounds.top);
	expect(sidebarBounds.right).toBeLessThan(canvasBounds.right);
	expect(sidebarBounds.bottom).toBeLessThan(minimapBounds.top);
	const sectionLabel = page.getByText(sectionTitle, { exact: true });
	await expect.element(sectionLabel).toBeVisible();
	const label = sectionLabel.element().closest('.svelte-flow__viewport-front > div');
	const question = page
		.getByTestId('svelte-flow__wrapper')
		.getByText('How old are you?', { exact: true })
		.element()
		.closest('.svelte-flow__node');
	if (!label || !question) throw new Error('Expected the section label and the first question');
	expect(label.getBoundingClientRect().bottom).toBeLessThan(question.getBoundingClientRect().top);
	await page.getByText('Q1.1 OR Q2.1', { exact: true }).click();
	// When: each question read is its own block, joined by the rule's connector.
	const blocks = details.getByRole('listitem');
	await expect
		.poll(() => blocks.nth(0).element().textContent)
		.toMatch(/Q1.1.*What is your role\?.*is not.*“Researcher”/s);
	await expect.element(blocks.nth(1)).toHaveAccessibleName('OR');
	expect(blocks.nth(2).element().textContent).toMatch(/Q2.1.*How old are you\?.*at most.*18/s);
	// Then: the action and where the interview continues.
	await expect.element(details.getByText('Continue to outro')).toBeVisible();
	await details.getByRole('button', { name: 'Close details' }).click();
	await expect.element(details).not.toBeInTheDocument();
});

test('previews a question and jumps only when requested', async () => {
	await page.viewport(640, 900);
	const section = newSection();
	const question = {
		...newQuestion(),
		main_question: { en: 'How did you hear about us?' },
		probes: [{ en: 'What caught your attention?' }]
	};
	const onjump = vi.fn();
	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [question] },
		languages: ['en'],
		onjump
	});

	const node = page.getByRole('button', {
		name: 'Q1.1 · How did you hear about us?',
		exact: true
	});
	const details = page.getByRole('complementary', { name: /How did you hear about us/ });
	await node.click();
	await expect.element(details.getByText('What caught your attention?')).toBeVisible();
	const canvas = page.getByRole('group', { name: 'Flow diagram' });
	expect(details.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
		canvas.element().getBoundingClientRect().bottom
	);
	expect(onjump).not.toHaveBeenCalled();

	await userEvent.keyboard('{Escape}');
	await expect.element(details).not.toBeInTheDocument();
	await expect.element(node).toHaveFocus();

	await userEvent.keyboard('{Enter}');
	await expect.element(details).toHaveFocus();
	await details.getByRole('button', { name: 'Edit question in guide' }).click();
	expect(onjump).toHaveBeenCalledExactlyOnceWith(question.id);
	await expect.element(details).not.toBeInTheDocument();

	const order = page.getByRole('button', { name: /^Guide order from Introduction to Q1.1/ });
	order.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
	const orderDetails = page.getByRole('complementary', { name: 'Guide order' });
	await expect.element(orderDetails.getByText('Introduction')).toBeVisible();
	await expect.element(orderDetails.getByText('Q1.1 · How did you hear about us?')).toBeVisible();
});

test('shows action colors and arrows to the next question or section', async () => {
	await page.viewport(1280, 900);
	const sections = [newSection(), newSection(), newSection()];
	const first = newQuestion();
	const second = newQuestion();
	const third = newQuestion();
	first.conditions = [
		{ id: 'probes', action: 'skip_probes', blocks: [] },
		{ id: 'section', action: 'skip_section', blocks: [] },
		{ id: 'end', action: 'end_interview', blocks: [] }
	];

	await render(InterviewGuideFlow, {
		sections,
		questions: {
			[sections[0].id]: [first, second, ...Array.from({ length: 45 }, () => newQuestion())],
			[sections[2].id]: [third]
		},
		languages: ['en']
	});

	const legend = page.getByRole('group', { name: 'Conditional action colors' });
	for (const label of ['End interview', 'Skip section', 'Skip question', 'Skip probes']) {
		await expect.element(legend.getByText(label)).toBeVisible();
	}
	for (const [id, label, targetId] of [
		// Beside its question, skipping probes continues to the next item.
		['probes', 'Continue to Q1.2', second.id],
		['section', 'Continue to Q3.1', third.id]
	]) {
		await expect
			.poll(() => {
				const path = document.querySelector<SVGPathElement>(
					`[data-id="continue-${id}"][aria-label="${label}"] .svelte-flow__edge-path[marker-end]`
				);
				const target = document.querySelector(
					`[data-nodeid="${targetId}"][data-handleid="continuation-in"]`
				);
				const transform = path?.getScreenCTM();
				if (!path || !target || !transform) return Infinity;
				const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(transform);
				const bounds = target.getBoundingClientRect();
				return Math.hypot(end.x - bounds.right, end.y - (bounds.top + bounds.height / 2));
			})
			.toBeLessThan(2);
	}
	expect(document.querySelector('[data-id="continue-end"]')).toBeNull();
	expect(nodesAreInView(third.id)).toBe(false);
	await page.getByText('Continue to Q3.1', { exact: true }).click();
	await expect.poll(() => nodesAreInView(first.id, 'rule-section', third.id)).toBe(true);
});

test('says how a negated block negates its checks', async () => {
	await page.viewport(1400, 900);
	const section = newSection();
	const role = { ...newQuestion(), main_question: { en: 'What is your role?' } };
	const decision = newQuestion();
	const block = (
		evaluation: LocalConditionBlock['evaluation'],
		combine_next: 'AND' | 'OR' | null = 'AND'
	): LocalConditionBlock => ({
		question_context: { sectionId: section.id, questionId: role.id, part: 'main' },
		evaluation,
		negated: true,
		combine_next
	});
	decision.conditions = [
		{
			id: 'negations',
			action: 'skip_question',
			blocks: [
				block([{ trigger_value: 18, comparison_operator: '<' }]),
				block([{ trigger_value: 'Researcher', combine_next: 'OR' }, { trigger_value: 'Student' }]),
				block([{ trigger_value: 'Researcher', combine_next: 'AND' }, { trigger_value: 'Student' }]),
				block([
					{ trigger_value: 'Researcher', combine_next: 'AND' },
					{ trigger_value: 'Student', combine_next: 'OR' },
					{ trigger_value: 'Practitioner' }
				]),
				block(
					[
						{ trigger_value: 18, comparison_operator: '<', combine_next: 'OR' },
						{ trigger_value: 65, comparison_operator: '>' }
					],
					null
				)
			]
		}
	];
	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [role, decision] },
		languages: ['en']
	});

	await page.getByText(/^Q1\.1 AND/).click();
	const blocks = page.getByRole('complementary').getByRole('listitem');
	await expect.poll(() => blocks.nth(0).element().textContent).toMatch(/at least\s*18/);
	expect(blocks.nth(0).element().textContent).not.toMatch(/NOT/);
	const text = (index: number) => blocks.nth(index).element().textContent?.replace(/\s+/g, '');
	expect(text(2)).toMatch(/isNOT\(“Researcher”OR“Student”\)/);
	expect(text(4)).toMatch(/isNOT\(“Researcher”AND“Student”\)/);
	expect(text(6)).toMatch(/isNOT\(“Researcher”AND“Student”OR“Practitioner”\)/);
	expect(text(8)).toMatch(/NOT\(lessthan18ORmorethan65\)/);
});

test('draws alternatives side by side under a fork', async () => {
	await page.viewport(1400, 900);
	const section = newSection();
	const age = {
		...newQuestion(),
		main_question: { en: 'How old are you?' },
		survey_item: { type: 'number' as const }
	};
	const school = { ...newQuestion(), main_question: { en: 'What about school?' } };
	const work = { ...newQuestion(), main_question: { en: 'What about work?' } };
	const after = newQuestion();
	const skipIf = (id: string, operator: '>=' | '<') => ({
		id,
		action: 'skip_question' as const,
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: age.id, part: 'main' as const },
				evaluation: [{ trigger_value: 18, comparison_operator: operator }]
			}
		]
	});
	school.conditions = [skipIf('adults', '>=')];
	work.conditions = [skipIf('minors', '<')];

	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [age, school, work, after] },
		languages: ['en']
	});

	const node = (id: string) =>
		document.querySelector(`.svelte-flow__node[data-id="${id}"]`)?.getBoundingClientRect();
	await expect.poll(() => node(`fork-${school.id}`)).toBeDefined();
	const [left, right] = [node(school.id)!, node(work.id)!];
	expect(left.top).toBe(right.top);
	expect(right.left).toBeGreaterThan(left.right);
	// The conditions are folded into the fork: no rule cards, no continuation arrows.
	expect(document.querySelector('[data-id="rule-adults"], [data-id="rule-minors"]')).toBeNull();
	await expect
		.poll(() => document.querySelector(`[data-id="dependency-${age.id}-fork-${school.id}"]`))
		.not.toBeNull();
	const canvas = page.getByTestId('svelte-flow__wrapper');
	await expect.element(canvas.getByText('Asked if Q1.1 < 18')).toBeInTheDocument();
	await expect.element(canvas.getByText('Asked if Q1.1 ≥ 18')).toBeInTheDocument();
	await expect.element(canvas.getByText('One of Q1.2 and Q1.3')).toBeInTheDocument();
	await expect.element(canvas.getByText('Both if Q1.1 is unanswered')).toBeInTheDocument();
	// Both alternatives continue to the next question.
	for (const from of [school, work]) {
		expect(document.querySelector(`[data-id="next-${from.id}-${after.id}"]`)).not.toBeNull();
	}

	await canvas.getByText('One of Q1.2 and Q1.3').click();
	const details = page.getByRole('complementary');
	await expect.element(details.getByText(/asked one of Q1.2 and\s+Q1.3/)).toBeVisible();
	await expect.element(details.getByText(/Q1.2 · Skip question/)).toBeVisible();
	await expect.element(details.getByText(/Q1.3 · Skip question/)).toBeVisible();
});

test('uses the same clearance for skips ending at a question and at a fork header', async () => {
	const section = newSection();
	const age = { ...newQuestion(), survey_item: { type: 'number' as const } };
	const [first, second, young, adult] = Array.from({ length: 4 }, () => newQuestion());
	const skip = (id: string, operator: '<' | '>=' | '==') => ({
		id,
		action: 'skip_question' as const,
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: age.id, part: 'main' as const },
				evaluation: [{ trigger_value: 18, comparison_operator: operator }]
			}
		]
	});
	// The first two questions have identical skip rules and can both be asked.
	first.conditions = [skip('to-question', '==')];
	second.conditions = [skip('to-fork', '==')];
	young.conditions = [skip('adults', '>=')];
	adult.conditions = [skip('minors', '<')];
	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [age, first, second, young, adult] },
		languages: ['en']
	});
	const edge = (rule: string) =>
		document.querySelector<SVGPathElement>(`[data-id="continue-${rule}"] .svelte-flow__edge-path`);
	await expect.poll(() => edge('to-fork')).not.toBeNull();
	expect(document.querySelector(`[data-id="fork-${young.id}"]`)).not.toBeNull();
	expect(edge('to-fork')!.getBBox().width).toBeCloseTo(edge('to-question')!.getBBox().width, 0);
});

test('nests shorter lanes inside longer ones, each clear only of the cards beside it', async () => {
	const [first, second] = [newSection(), newSection()];
	const age = { ...newQuestion(), survey_item: { type: 'number' as const } };
	const [skipper, skipped, young, adult] = Array.from({ length: 4 }, () => newQuestion());
	const rule = (
		id: string,
		action: 'skip_section' | 'skip_question',
		operator: '==' | '>=' | '<' = '=='
	) => ({
		id,
		action,
		blocks: [
			{
				question_context: { sectionId: first.id, questionId: age.id, part: 'main' as const },
				evaluation: [{ trigger_value: 18, comparison_operator: operator }]
			}
		]
	});
	// Skipping the section passes the short skip and the fork below it.
	age.conditions = [rule('long', 'skip_section')];
	skipper.conditions = [rule('short', 'skip_question')];
	// Complementary skips make the last two alternatives.
	young.conditions = [rule('adults', 'skip_question', '>=')];
	adult.conditions = [rule('minors', 'skip_question', '<')];
	await render(InterviewGuideFlow, {
		sections: [first, second],
		questions: {
			[first.id]: [age, skipper, skipped, young, adult],
			[second.id]: [newQuestion()]
		},
		languages: ['en']
	});
	const box = (id: string) =>
		document.querySelector<SVGPathElement>(`[data-id="${id}"] .svelte-flow__edge-path`)?.getBBox();
	await expect.poll(() => box('continue-long')).toBeDefined();
	expect(document.querySelector(`[data-id="fork-${young.id}"]`)).not.toBeNull();
	const right = (id: string) => box(id)!.x + box(id)!.width;
	expect(right('continue-long')).toBeGreaterThan(right('continue-short'));
	// The fork is below the short skip: it does not push that lane out.
	expect(box('continue-short')!.width).toBeLessThan(80);
	// Nor does it widen a dependency between neighbouring rows above it.
	expect(box(`dependency-${age.id}-before-${skipper.id}`)!.width).toBeLessThan(60);
});

test('notes that answering "Other" asks both alternatives', async () => {
	const section = newSection();
	const role = {
		...newQuestion(),
		can_skip: false,
		survey_item: {
			type: 'radio' as const,
			with_other: true,
			options: [
				{ id: 'student', text: { en: 'Student' } },
				{ id: 'researcher', text: { en: 'Researcher' } }
			]
		}
	};
	const [course, field] = [newQuestion(), newQuestion()];
	const skipIf = (id: string, option_id: string) => ({
		id,
		action: 'skip_question' as const,
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: role.id, part: 'main' as const },
				evaluation: [{ option_id }]
			}
		]
	});
	course.conditions = [skipIf('not-course', 'researcher')];
	field.conditions = [skipIf('not-field', 'student')];

	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [role, course, field] },
		languages: ['en']
	});

	const canvas = page.getByTestId('svelte-flow__wrapper');
	await expect.element(canvas.getByText('One of Q1.2 and Q1.3')).toBeInTheDocument();
	await expect
		.element(canvas.getByText('Both if Q1.1 is answered with “Other”'))
		.toBeInTheDocument();
	await canvas.getByText('One of Q1.2 and Q1.3').click();
	await expect
		.element(page.getByRole('complementary').getByText(/If Q1.1 is answered with “Other”, neither/))
		.toBeVisible();
});

test("highlights a selected question's paths and lists them", async () => {
	await page.viewport(1280, 900);
	const section = newSection();
	const [role, tools, budget, team] = ['Role?', 'Tools?', 'Budget?', 'Team?'].map((text) => ({
		...newQuestion(),
		main_question: { en: text }
	}));
	const reads = (question: { id: string }, value: string): LocalConditionBlock => ({
		question_context: { sectionId: section.id, questionId: question.id, part: 'main' },
		evaluation: [{ trigger_value: value }]
	});
	// Lands on Tools: skipping Role continues to it.
	role.conditions = [{ id: 'arrive', action: 'skip_question', blocks: [] }];
	tools.conditions = [{ id: 'own', action: 'skip_probes', blocks: [reads(role, 'Student')] }];
	budget.conditions = [{ id: 'reader', action: 'skip_question', blocks: [reads(tools, 'None')] }];
	team.conditions = [{ id: 'unrelated', action: 'skip_question', blocks: [reads(role, 'Solo')] }];

	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [role, tools, budget, team] },
		languages: ['en']
	});

	await expect.element(page.getByText('Q1.1 == “Student”', { exact: true })).toBeInTheDocument();

	const opacity = (selector: string) =>
		getComputedStyle(document.querySelector<HTMLElement>(selector)!).opacity;
	const edge = (id: string) => `[data-id="${id}"] .svelte-flow__edge-path`;
	await expect
		.poll(() => document.querySelector(edge(`dependency-${role.id}-before-${team.id}`)))
		.not.toBeNull();
	await page.getByRole('button', { name: 'Q1.2 · Tools?', exact: true }).click();

	for (const rule of ['arrive', 'own', 'reader']) {
		await expect.poll(() => opacity(`.svelte-flow__node[data-id="rule-${rule}"]`)).toBe('1');
	}
	await expect.poll(() => opacity('.svelte-flow__node[data-id="rule-unrelated"]')).toBe('0.4');
	expect(opacity(edge(`dependency-${role.id}-${tools.id}`))).toBe('0.85');
	expect(opacity(edge(`dependency-${tools.id}-before-${budget.id}`))).toBe('0.85');
	expect(opacity(edge(`dependency-${role.id}-before-${team.id}`))).toBe('0.15');
	expect(opacity(edge('continue-arrive'))).toBe('1');
	expect(opacity(edge('continue-unrelated'))).toBe('0.15');

	const details = page.getByRole('complementary');
	await expect.element(details.getByText('Conditions')).toBeVisible();
	await expect.element(details.getByText('Answer read by')).toBeVisible();
	await expect.element(details.getByText('Arrived at from')).toBeVisible();
	await details.getByRole('button', { name: /Q1.3 · Skip question/ }).click();
	await expect
		.element(details.getByRole('heading', { name: 'Q1.3 · Skip question' }))
		.toBeVisible();
	await expect.poll(() => opacity('.svelte-flow__node[data-id="rule-own"]')).toBe('0.4');

	// The section's frame is background: clicking it clears the selection.
	document
		.querySelector(`.svelte-flow__node[data-id="section-${section.id}"]`)!
		.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	await expect.element(details).not.toBeInTheDocument();
	await expect.poll(() => opacity('.svelte-flow__node[data-id="rule-own"]')).toBe('1');
});

test.each([
	{ count: 3, can_skip: false },
	{ count: 4, can_skip: false },
	{ count: 4, can_skip: true }
])('draws a single $count-way fork (source can skip: $can_skip)', async ({ count, can_skip }) => {
	await page.viewport(1800, 1000);
	const section = newSection();
	const options = ['Speed', 'Ease of use', 'Cost', 'Reliability'].slice(0, count).map((id) => ({
		id,
		text: { en: id }
	}));
	const source = {
		...newQuestion(),
		can_skip,
		main_question: { en: 'Which improvement is your priority?' },
		survey_item: { type: 'radio' as const, options }
	};
	const branches = options.map(({ id }) => ({
		...newQuestion(),
		main_question: { en: `Tell us about ${id}` },
		conditions: [
			{
				id: `skip-${id}`,
				action: 'skip_question' as const,
				blocks: [
					{
						question_context: {
							sectionId: section.id,
							questionId: source.id,
							part: 'main' as const
						},
						evaluation: [{ option_id: id }],
						negated: true
					}
				]
			}
		]
	}));
	const after = newQuestion();
	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [source, ...branches, after] },
		languages: ['en']
	});
	const canvas = page.getByTestId('svelte-flow__wrapper');
	const numbers = branches.map((_, index) => `Q1.${index + 2}`);
	const alternatives = `${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
	const label = `One of ${alternatives}`;
	await expect.element(canvas.getByText(label, { exact: true })).toBeInTheDocument();
	await expect
		.poll(() => document.querySelectorAll('.svelte-flow__node[data-id^="fork-"]').length)
		.toBe(1);
	await expect
		.poll(() => document.querySelectorAll('.svelte-flow__edge[data-id^="dependency-"]').length)
		.toBe(1);
	await expect
		.poll(() => document.querySelectorAll('.svelte-flow__edge[data-id^="branch-"]').length)
		.toBe(count);
	const bounds = (id: string) =>
		document.querySelector(`.svelte-flow__node[data-id="${id}"]`)!.getBoundingClientRect();
	await expect.poll(() => bounds(branches[0].id).width).toBeGreaterThan(0);
	const boxes = branches.map(({ id }) => bounds(id));
	// Account for canvas zoom when checking the room left for rounded bends.
	const scale = boxes[0].width / 232;
	expect((boxes[0].top - bounds(`fork-${branches[0].id}`).bottom) / scale).toBeGreaterThan(64);
	expect(
		(bounds(after.id).top - Math.max(...boxes.map((box) => box.bottom))) / scale
	).toBeGreaterThan(64);
	for (const branch of branches) {
		const path = document.querySelector<SVGPathElement>(
			`[data-id="branch-${branch.id}"] .svelte-flow__edge-path`
		)!;
		const length = path.getTotalLength();
		let previousY = path.getPointAtLength(0).y;
		for (let step = 1; step <= 40; step++) {
			const point = path.getPointAtLength((length * step) / 40);
			expect(point.y).toBeGreaterThanOrEqual(previousY - 0.01);
			previousY = point.y;
		}
	}
	for (let index = 1; index < boxes.length; index++) {
		expect(boxes[index].top).toBe(boxes[0].top);
		expect(boxes[index].left).toBeGreaterThan(boxes[index - 1].right);
	}
	for (const branch of branches) {
		expect(document.querySelector(`[data-id="next-${branch.id}-${after.id}"]`)).not.toBeNull();
		expect(document.querySelector(`[data-id="rule-${branch.conditions[0].id}"]`)).toBeNull();
	}
	if (can_skip) {
		await expect.element(canvas.getByText('All if Q1.1 is unanswered')).toBeInTheDocument();
	} else {
		await expect.element(canvas.getByText('All if Q1.1 is unanswered')).not.toBeInTheDocument();
	}
	await canvas.getByText(label, { exact: true }).click();
	const details = page.getByRole('complementary');
	await expect
		.element(details.getByText(`Respondents are asked one of ${alternatives},`, { exact: false }))
		.toBeVisible();
	for (let index = 2; index <= count + 1; index++) {
		await expect
			.element(details.getByText(`Q1.${index} · Skip question`, { exact: true }))
			.toBeVisible();
	}
});

test('rebuilds forks, paths and selections as the guide is edited', async () => {
	await page.viewport(1600, 1000);
	const section = newSection();
	const moved = newSection();
	const source = {
		...newQuestion(),
		can_skip: false,
		survey_item: {
			type: 'radio' as const,
			options: [
				{ id: 'a', text: { en: 'A' } },
				{ id: 'b', text: { en: 'B' } }
			]
		}
	};
	const branches = ['a', 'b'].map((option_id) => ({
		...newQuestion(),
		main_question: { en: `Follow-up ${option_id}` },
		conditions: [
			{
				id: `skip-${option_id}`,
				action: 'skip_question' as const,
				blocks: [
					{
						question_context: {
							sectionId: section.id,
							questionId: source.id,
							part: 'main' as const
						},
						evaluation: [{ option_id }],
						negated: true
					}
				]
			}
		]
	}));
	const after = newQuestion();
	const original = { [section.id]: [source, ...branches, after] };
	const view = await render(InterviewGuideFlow, {
		sections: [section],
		questions: original,
		languages: ['en']
	});
	const fork = () => document.querySelector(`[data-id="fork-${branches[0].id}"]`);
	await expect.poll(fork).not.toBeNull();
	fork()!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	await expect
		.element(page.getByRole('complementary').getByText(/Respondents are asked one of/))
		.toBeVisible();

	// A condition edit can make both questions reachable on the same answer.
	await view.rerender({
		questions: {
			[section.id]: [
				source,
				branches[0],
				{
					...branches[1],
					conditions: branches[1].conditions.map((rule) => ({
						...rule,
						blocks: rule.blocks.map((block) => ({ ...block, negated: false }))
					}))
				},
				after
			]
		}
	});
	await expect.poll(fork).toBeNull();
	await expect.poll(() => document.querySelector('[data-id="rule-skip-a"]')).not.toBeNull();
	await view.rerender({ questions: original });
	await expect.poll(fork).not.toBeNull();

	// Removing an option invalidates a rule: restore individual cards and remove
	// the exclusive claim even while the old fork's rules are being inspected.
	await view.rerender({
		questions: {
			[section.id]: [
				{
					...source,
					survey_item: { ...source.survey_item, options: source.survey_item.options.slice(0, 1) }
				},
				...branches,
				after
			]
		}
	});
	await expect.poll(fork).toBeNull();
	await expect
		.element(page.getByRole('complementary').getByText(/Respondents are asked one of/))
		.not.toBeInTheDocument();
	await expect.poll(() => document.querySelector('[data-id="rule-skip-b"]')).not.toBeNull();
	await expect.element(page.getByRole('complementary').getByText('“Missing option”')).toBeVisible();

	await view.rerender({ questions: original });
	await expect.poll(fork).not.toBeNull();
	// Moving one branch into another section must not leave it folded away.
	await view.rerender({
		sections: [section, moved],
		questions: {
			[section.id]: [source, branches[0]],
			[moved.id]: [branches[1], after]
		}
	});
	await expect.poll(fork).toBeNull();
	await expect.poll(() => document.querySelector('[data-id="rule-skip-b"]')).not.toBeNull();

	await view.rerender({ sections: [section], questions: { [section.id]: [...branches, after] } });
	await expect.poll(fork).toBeNull();
	await expect
		.element(page.getByRole('complementary').getByText('Missing question').first())
		.toBeVisible();
	// Deleting every inspected rule closes stale details instead of dimming the diagram.
	await view.rerender({ questions: { [section.id]: [after] } });
	await expect.element(page.getByRole('complementary')).not.toBeInTheDocument();
	await expect
		.poll(() => document.querySelectorAll('.svelte-flow__edge[data-id^="dependency-"]').length)
		.toBe(0);
});

test('explains action precedence and places rules before, beside and after their question', async () => {
	const section = newSection();
	const source = newQuestion();
	const owner = { ...newQuestion(), main_question: { en: 'Continue or stop?' } };
	const next = newQuestion();
	const actions = ['skip_probes', 'skip_question', 'skip_section', 'end_interview'] as const;
	owner.conditions = actions.map((action) => ({
		id: action,
		action,
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: source.id, part: 'main' },
				evaluation: [{ trigger_value: 'Stop' }]
			}
		]
	}));
	owner.conditions.push({
		id: 'finish',
		action: 'skip_question',
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: owner.id, part: 'main' },
				evaluation: [{ trigger_value: 'Enough' }]
			}
		]
	});
	owner.conditions.push({
		id: 'mixed',
		action: 'skip_section',
		blocks: [
			{
				question_context: { sectionId: section.id, questionId: source.id, part: 'main' },
				evaluation: [{ trigger_value: 'Continue' }],
				combine_next: 'AND'
			},
			{
				question_context: { sectionId: section.id, questionId: owner.id, part: 'main' },
				evaluation: [{ trigger_value: 'Stop' }]
			}
		]
	});
	await render(InterviewGuideFlow, {
		sections: [section],
		questions: { [section.id]: [source, owner, next] },
		languages: ['en']
	});
	const clickRule = (id: string) =>
		document
			.querySelector(`[data-id="rule-${id}"]`)!
			.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	await expect.poll(() => document.querySelector('[data-id="rule-end_interview"]')).not.toBeNull();
	const bounds = (id: string) =>
		document.querySelector(`.svelte-flow__node[data-id="${id}"]`)!.getBoundingClientRect();
	const before = `before-${owner.id}`;
	const after = `after-${owner.id}`;
	// Both continue in the main column: skipping probes before asking still
	// checks the after-answer rules, finishing early passes them.
	const continues = (rule: string) =>
		document.querySelector(`[data-id="continue-${rule}"]`)?.getAttribute('aria-label');
	await expect.poll(() => continues('skip_probes')).toBe('Continue to Q1.3');
	expect(continues('finish')).toBe('Continue to Q1.3');
	const endsAt = (rule: string, node: string) => {
		const path = document.querySelector<SVGPathElement>(
			`[data-id="continue-${rule}"] .svelte-flow__edge-path`
		)!;
		const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM()!);
		const handle = document
			.querySelector(`[data-nodeid="${node}"][data-handleid="continuation-in"]`)!
			.getBoundingClientRect();
		return Math.hypot(end.x - handle.right, end.y - (handle.top + handle.height / 2));
	};
	expect(endsAt('skip_probes', after)).toBeLessThan(2);
	expect(endsAt('finish', next.id)).toBeLessThan(2);
	// Neither goes around the cards. The bottom card's arrow drops from its bottom
	// left, down and left in one turn; the card above it runs down the gap.
	const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
	const arrow = (rule: string) => rect(`[data-id="continue-${rule}"] .svelte-flow__edge-path`);
	const question = rect(`.svelte-flow__node[data-id="${owner.id}"]`);
	const probes = rect('.svelte-flow__node[data-id="rule-skip_probes"]');
	const finish = rect('.svelte-flow__node[data-id="rule-finish"]');
	expect(arrow('skip_probes').right).toBeLessThanOrEqual(probes.left + 1);
	expect(arrow('skip_probes').left).toBeGreaterThanOrEqual(question.right - 1);
	expect(arrow('finish').top).toBeGreaterThanOrEqual(finish.bottom - 1);
	expect(arrow('finish').right).toBeLessThan(finish.left + 24);
	expect(arrow('finish').left).toBeGreaterThanOrEqual(question.right - 1);
	const card = bounds(owner.id);
	// Skipping probes changes how the question is asked, not the route: beside it.
	const routing = actions.filter((action) => action !== 'skip_probes');
	for (const action of routing) {
		expect(bounds(`rule-${action}`).bottom).toBeLessThan(card.top);
		expect(bounds(`rule-${action}`).left).toBeCloseTo(card.left, 1);
	}
	// So does finishing it early: beside it, below what is checked before asking.
	expect(bounds('rule-skip_probes').left).toBeGreaterThan(card.right);
	expect(bounds('rule-skip_probes').top).toBeGreaterThan(card.top);
	expect(bounds('rule-skip_probes').top).toBeLessThan(card.bottom);
	expect(bounds('rule-finish').left).toBeCloseTo(bounds('rule-skip_probes').left, 1);
	expect(bounds('rule-finish').top).toBeGreaterThan(bounds('rule-skip_probes').bottom);
	expect(
		document.querySelector(`[data-nodeid="rule-end_interview"][data-handleid="continuation-out"]`)
	).toBeNull();
	// Cards fit their content: an end card has no "Continue to" line.
	await expect
		.poll(() => bounds('rule-end_interview').height)
		.toBeLessThan(bounds('rule-skip_section').height - 8);
	const stacked = routing.map((action) => bounds(`rule-${action}`)).sort((a, b) => a.top - b.top);
	for (const [index, box] of stacked.slice(1).entries()) {
		expect(box.top).toBeGreaterThan(stacked[index].bottom);
	}
	expect(bounds('rule-mixed').left).toBeCloseTo(card.left, 1);
	expect(bounds('rule-mixed').top).toBeGreaterThan(card.bottom);
	expect(bounds(before).bottom).toBeLessThan(card.top);
	expect(bounds(after).top).toBeGreaterThan(card.bottom);
	for (const id of [
		`next-${source.id}-${before}`,
		`next-${before}-${owner.id}`,
		`next-${owner.id}-${after}`,
		`during-${owner.id}`,
		// What the card beside the question reads arrives at the question.
		`dependency-${source.id}-${owner.id}`,
		`continue-skip_probes`,
		`continue-finish`
	]) {
		await expect
			.poll(() => document.querySelector(`[data-id="${id}"] .svelte-flow__edge-path`))
			.not.toBeNull();
	}
	clickRule('end_interview');
	const details = page.getByRole('complementary');
	await expect.element(details.getByText('Checked before this question is asked.')).toBeVisible();
	await expect.element(details.getByText(/only the strongest action runs/)).toBeVisible();
	expect(
		details
			.getByText(/only the strongest action runs/)
			.element()
			.textContent?.replace(/\s+/g, ' ')
	).toContain('End interview → Skip section → Skip question → Skip probes.');
	expect(document.querySelector('[data-id="continue-end_interview"]')).toBeNull();
	clickRule('mixed');
	await expect
		.element(details.getByText('Checked after this question’s main answer.'))
		.toBeVisible();
	// Finishing early is checked after the answer too: the two compete.
	await expect.element(details.getByText(/only the strongest action runs/)).toBeVisible();
	await expect.element(details.getByText('Skip rest of section').first()).toBeVisible();
});
