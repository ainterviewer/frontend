<script lang="ts">
	import '@xyflow/svelte/style.css';

	import {
		Background,
		BackgroundVariant,
		Controls,
		type Edge,
		MarkerType,
		MiniMap,
		type Node,
		SvelteFlow
	} from '@xyflow/svelte';
	import { tick } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';

	import { findAlternatives } from '$lib/guide/branches';
	import { conditionOptions, conditionRowLabel, mayGoUnasked } from '$lib/guide/conditions';
	import { pick } from '$lib/guide/localized';
	import type { GuideQuestion, GuideSection, GuideTop } from '$lib/guide/types';

	import GuideFlowBranchEdge from './GuideFlowBranchEdge.svelte';
	import GuideFlowConditionGroup from './GuideFlowConditionGroup.svelte';
	import { setCardHeightReporter } from './guideFlowContext';
	import GuideFlowLaneEdge from './GuideFlowLaneEdge.svelte';
	import GuideFlowNode from './GuideFlowNode.svelte';
	import GuideFlowSection from './GuideFlowSection.svelte';
	import GuideFlowViewport from './GuideFlowViewport.svelte';

	let {
		sections,
		questions,
		languages,
		messages,
		onjump
	}: {
		sections: GuideSection[];
		questions: Record<string, GuideQuestion[]>;
		languages: string[];
		messages?: Pick<GuideTop, 'introduction' | 'outro'>;
		onjump?: (id: string) => void;
	} = $props();

	type Condition = GuideQuestion['conditions'][number];
	type Action = Condition['action'];
	const actions = {
		skip_probes: {
			label: 'Skip probes',
			cardClass: 'border-sky-300 bg-sky-50 text-sky-950',
			color: '#0284c7',
			dash: '3 4'
		},
		skip_question: {
			label: 'Skip question',
			cardClass: 'border-amber-300 bg-amber-50 text-amber-950',
			color: '#d97706',
			dash: '5 4'
		},
		skip_section: {
			label: 'Skip section',
			cardClass: 'border-violet-300 bg-violet-50 text-violet-950',
			color: '#7c3aed',
			dash: '7 4'
		},
		end_interview: {
			label: 'End interview',
			cardClass: 'border-rose-300 bg-rose-50 text-rose-950',
			color: '#e11d48',
			dash: 'none'
		}
	} satisfies Record<Action, { label: string; cardClass: string; color: string; dash: string }>;
	type Details =
		| { kind: 'guide'; id: string }
		| { kind: 'rules'; ids: string[] }
		| { kind: 'order'; source: string; target: string };

	const detailsId = $props.id();
	const detailsTrigger = {
		ariaRole: 'button',
		domAttributes: { 'aria-controls': detailsId }
	} as const;
	const arrow = { type: MarkerType.ArrowClosed, color: '#64748b' };

	const nodeTypes = {
		guide: GuideFlowNode,
		section: GuideFlowSection,
		conditions: GuideFlowConditionGroup
	};
	const edgeTypes = {
		dependency: GuideFlowLaneEdge,
		continuation: GuideFlowLaneEdge,
		beside: GuideFlowLaneEdge,
		branch: GuideFlowBranchEdge
	};
	const FIT_OPTIONS = { padding: '8%', maxZoom: 1 } as const;
	let details = $state.raw<Details>();
	let opener: HTMLElement | SVGElement | undefined;
	let selectedRuleIds = $derived(details?.kind === 'rules' ? details.ids : []);
	let viewport = $state<ReturnType<typeof GuideFlowViewport>>();

	function title(text: string | undefined, fallback: string) {
		const compact = text?.trim().replace(/\s+/g, ' ') ?? '';
		return compact || fallback;
	}

	function questionById(id: string) {
		for (const section of sections) {
			const question = (questions[section.id] ?? []).find((candidate) => candidate.id === id);
			if (question) return { question, section };
		}
		return undefined;
	}

	function dependencyStyle(highlighted?: boolean) {
		const width = highlighted ? 3 : 1.5;
		const opacity = highlighted === false ? 0.15 : 0.85;
		return `stroke: #7c3aed; stroke-width: ${width}; stroke-dasharray: 5 4; opacity: ${opacity}`;
	}

	function actionEdge(action: Action) {
		const { color, dash } = actions[action];
		return {
			style: `stroke: ${color}; stroke-width: 2.5; stroke-dasharray: ${dash}`,
			markerEnd: { type: MarkerType.ArrowClosed, color }
		};
	}

	type Combine = 'AND' | 'OR';
	type Check = { combine?: Combine; symbol: string; verb: string; value: string; numeric: boolean };

	const COMPARISONS = {
		'==': 'is',
		'<': 'less than',
		'<=': 'at most',
		'>': 'more than',
		'>=': 'at least'
	} as const;

	// A negated block with one check reads as the opposite comparison.
	const NEGATED_COMPARISONS = {
		'==': 'is not',
		'<': 'at least',
		'<=': 'more than',
		'>': 'at most',
		'>=': 'less than'
	} as const;

	const combine = (previous?: { combine_next?: string | null }): Combine =>
		previous?.combine_next === 'OR' ? 'OR' : 'AND';

	function conditionBlocks(condition: Condition) {
		return condition.blocks.map((block, index) => {
			const { questionId, part, row } = block.question_context;
			const source = questionById(questionId)?.question;
			// A grid is read a row at a time: "every row", or the row's text.
			const rowLabel = conditionRowLabel(row, source?.survey_item, languages);
			const classifying = block.trigger_type === 'classification';
			// "Only" is part of what NOT denies, so an exclusive block keeps the NOT
			// in front of the group rather than folding it into the comparison.
			const negateCheck = !!block.negated && block.evaluation.length === 1 && !block.exclusive;
			const checks = block.evaluation.map((evaluation, checkIndex): Check => {
				const option = conditionOptions(source?.survey_item)?.find(
					(candidate) => candidate.id === evaluation.option_id
				);
				const value = evaluation.option_id
					? title(pick(option?.text, languages), option ? 'Blank option' : 'Missing option')
					: (evaluation.trigger_value ?? 'Missing value');
				const operator = evaluation.comparison_operator ?? '==';
				return {
					combine: checkIndex ? combine(block.evaluation[checkIndex - 1]) : undefined,
					symbol: classifying ? 'classified as' : operator,
					verb: classifying
						? `${negateCheck ? 'not ' : ''}classified as`
						: (negateCheck ? NEGATED_COMPARISONS : COMPARISONS)[operator],
					value: String(value),
					numeric: typeof value === 'number'
				};
			});
			// A comparison every check shares is said once, before the values: `is “A” OR “B”`.
			const sharedVerb =
				checks.length > 1 && checks.every(({ verb }) => verb === checks[0].verb)
					? checks[0].verb
					: undefined;
			return {
				combine: index ? combine(condition.blocks[index - 1]) : undefined,
				negated: !!block.negated,
				// NOT spans every check, so several are grouped in parentheses after it.
				groupNegated: !!block.negated && !negateCheck && checks.length > 0,
				// The options named and none besides them were ticked.
				exclusive: !!block.exclusive,
				sharedVerb,
				number: questionIndex.get(questionId)?.number,
				name: title(pick(source?.main_question, languages), 'Missing question'),
				part:
					rowLabel ??
					(part === 'both' ? 'answer and probes' : part === 'main' ? 'main answer' : 'probes'),
				row: rowLabel,
				checks
			};
		});
	}

	const quoted = ({ value, numeric }: Check) => (numeric ? value : `“${value}”`);

	// The compact form on a rule card in the canvas, e.g. `Q1.2 == “No”`.
	function conditionSummary(condition: Condition) {
		return conditionBlocks(condition)
			.map(({ number, row, combine, negated, exclusive, checks }, index) => {
				const expression =
					checks
						.map(
							(check) =>
								`${check.combine ? `${check.combine} ` : ''}${number ?? 'Missing question'}${row ? ` (${row})` : ''} ${check.symbol} ${quoted(check)}`
						)
						.join(' ') + (exclusive && checks.length ? ', nothing else' : '');
				const connector = index ? `${combine} ` : '';
				const text = expression || 'No checks configured';
				if (negated) return `${connector}NOT (${text})`;
				return connector + (checks.length > 1 && condition.blocks.length > 1 ? `(${text})` : text);
			})
			.join('\n');
	}

	function shortCondition(condition: Condition) {
		if (condition.blocks.length === 1) return conditionSummary(condition);
		return condition.blocks
			.map((block, index) => {
				const connector = index ? (condition.blocks[index - 1].combine_next ?? 'AND') + ' ' : '';
				return (
					connector +
					(questionIndex.get(block.question_context.questionId)?.number ?? 'Missing question')
				);
			})
			.join(' ');
	}

	let entries = $derived(
		sections.flatMap((section, sectionIndex) =>
			(questions[section.id] ?? []).map((question, index) => ({
				question,
				section,
				sectionIndex,
				number: `Q${sectionIndex + 1}.${index + 1}`
			}))
		)
	);
	let questionIndex = $derived(
		new SvelteMap(entries.map((entry, index) => [entry.question.id, { ...entry, index }]))
	);
	// A question card (w-58) and the gap beside it; the fork card above the
	// alternatives; the extra room below them, for their taller cards.
	const COLUMN = 304;
	const FORK_GAP = 184;
	const FORK_TAIL = 24;

	type Fork = {
		id: string;
		sourceId: string;
		// The alternatives, in guide order, drawn left to right.
		sides: GuideQuestion[];
		rules: Record<string, Condition>;
		exhaustive: boolean;
		// Respondents may leave the read question unanswered, and then get all alternatives.
		unanswered: boolean;
		// Or answer it with "Other", matching no option (see findAlternatives).
		other: boolean;
	};

	// Group a contiguous run of mutually exclusive questions on one source.
	// Only the last may have extra conditions (on itself), and only the first
	// may be read elsewhere, so no line crosses another branch's card.
	let forks = $derived.by(() => {
		const byQuestion = new SvelteMap<string, Fork>();
		const find = (id: string) => questionById(id)?.question;
		const readElsewhere = new Set(
			entries.flatMap(({ question }) =>
				question.conditions
					.flatMap((rule) => rule.blocks.map((block) => block.question_context.questionId))
					.filter((id) => id !== question.id)
			)
		);
		for (const section of sections) {
			const list = questions[section.id] ?? [];
			for (let index = 0; index + 1 < list.length; index++) {
				let fork: Fork | undefined;
				for (let end = index + 2; end <= list.length; end++) {
					const sides = list.slice(index, end);
					const alternatives = findAlternatives(sides, find);
					if (!alternatives) break;
					const fits = sides.every((question, side) => {
						const others = question.conditions.filter(
							(rule) => rule !== alternatives.rules[question.id]
						);
						return (
							(side === 0 || !readElsewhere.has(question.id)) &&
							(side === sides.length - 1
								? others.every((rule) =>
										rule.blocks.every((block) => block.question_context.questionId === question.id)
									)
								: !others.length)
						);
					});
					if (!fits) break;
					const source = questionIndex.get(alternatives.sourceId);
					if (!source || source.index >= (questionIndex.get(sides[0].id)?.index ?? 0)) break;
					fork = {
						id: `fork-${sides[0].id}`,
						...alternatives,
						sides,
						unanswered:
							source.question.can_skip !== false ||
							mayGoUnasked(
								{ sectionId: source.section.id, questionId: alternatives.sourceId },
								sections,
								questions
							)
					};
				}
				if (!fork) continue;
				for (const question of fork.sides) byQuestion.set(question.id, fork);
				index += fork.sides.length - 1;
			}
		}
		return byQuestion;
	});
	let foldedRuleIds = $derived(
		new Set([...forks.values()].flatMap((fork) => Object.values(fork.rules).map(({ id }) => id)))
	);
	// Conditions evaluated together share one place in guide order.
	type Phases = Record<'before' | 'during' | 'after', Condition[]>;
	let phases = $derived.by(() => {
		const byQuestion = new SvelteMap<string, Phases>();
		for (const { question } of entries) {
			const rules: Phases = { before: [], during: [], after: [] };
			for (const rule of question.conditions) {
				if (!foldedRuleIds.has(rule.id)) rules[phaseOf(rule, question.id)].push(rule);
			}
			// Beside a question, what is checked before asking it comes first.
			rules.during.sort(
				(a, b) => Number(afterAnswer(a, question.id)) - Number(afterAnswer(b, question.id))
			);
			byQuestion.set(question.id, rules);
		}
		return byQuestion;
	});

	const SYMBOLS = { '==': '=', '<': '<', '<=': '≤', '>': '>', '>=': '≥' } as const;
	const NEGATED_SYMBOLS = { '==': '≠', '<': '≥', '<=': '>', '>': '≤', '>=': '<' } as const;

	// When a question under a fork is asked: when its skip condition does not hold.
	function askedIf(rule: Condition) {
		const [block] = conditionBlocks(rule);
		const number = block?.number ?? '?';
		const [evaluation] = rule.blocks[0]?.evaluation ?? [];
		if (rule.blocks.length === 1 && block.checks.length === 1 && evaluation) {
			const symbols = rule.blocks[0].negated ? SYMBOLS : NEGATED_SYMBOLS;
			const symbol = symbols[evaluation.comparison_operator ?? '=='];
			return `Asked if ${number} ${symbol} ${quoted(block.checks[0])}`;
		}
		return `Asked unless ${conditionSummary(rule).replaceAll('\n', ' ')}`;
	}

	function forkText(fork: Fork) {
		const numbers = fork.sides.map(({ id }) => questionIndex.get(id)?.number ?? '?');
		const alternatives = `${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
		const source = questionIndex.get(fork.sourceId)?.number ?? '?';
		const both = [fork.unanswered && 'unanswered', fork.other && 'answered with “Other”']
			.filter(Boolean)
			.join(' or ');
		return {
			source,
			// When respondents are asked both alternatives after all.
			both: both && `${source} is ${both}`,
			choice: `${fork.exhaustive ? 'One' : 'At most one'} of ${alternatives}`,
			exhaustive: fork.exhaustive,
			alternatives,
			exception:
				fork.sides.length === 2
					? both && `Both if ${source} is ${both}`
					: [
							fork.unanswered && `All if ${source} is unanswered`,
							fork.other && `Multiple if ${source} is answered with “Other”`
						]
							.filter(Boolean)
							.join('; ')
		};
	}

	let selectedRules = $derived(
		selectedRuleIds.length
			? entries.flatMap((entry) =>
					entry.question.conditions
						.filter(({ id }) => selectedRuleIds.includes(id))
						.map((condition) => ({ ...entry, condition }))
				)
			: []
	);

	function destination(id: string, condition: Condition) {
		const entry = questionIndex.get(id);
		if (!entry || condition.action === 'end_interview') return undefined;
		const nextIndex =
			condition.action === 'skip_section'
				? entries.findIndex((candidate) => candidate.sectionIndex > entry.sectionIndex)
				: entry.index + 1;
		const next = entries[nextIndex];
		return {
			id: next?.question.id ?? 'outro',
			index: next ? nextIndex : entries.length,
			label: next ? `Continue to ${next.number}` : 'Continue to outro'
		};
	}

	function afterAnswer(condition: Condition, questionId: string) {
		return condition.blocks.some((block) => block.question_context.questionId === questionId);
	}

	// Skipping probes, or the rest of a question once its main answer is in,
	// changes how the question is asked, not where the guide goes next.
	function keepsRoute(condition: Condition, questionId: string) {
		return (
			condition.action === 'skip_probes' ||
			(condition.action === 'skip_question' && afterAnswer(condition, questionId))
		);
	}

	// The arrow from a card beside a question leaves the bottom card from its
	// bottom left: down, then left into the next item. One above another card
	// would cross it, so it leaves from its left, into the gap by the question.
	function besideExit(questionId: string, rule: Condition) {
		return phases.get(questionId)?.during.at(-1) === rule ? 'bottom' : 'left';
	}

	// Conditions that keep the route sit beside their question, unless an
	// alternative takes that place.
	function phaseOf(condition: Condition, questionId: string): keyof Phases {
		if (keepsRoute(condition, questionId) && !forks.has(questionId)) return 'during';
		return afterAnswer(condition, questionId) ? 'after' : 'before';
	}

	function outcomeName(condition: Condition, questionId: string) {
		const after = afterAnswer(condition, questionId);
		if (condition.action === 'skip_question' && after) return 'Finish question early';
		if (
			condition.action === 'skip_section' &&
			(after || !questionIndex.get(questionId)?.number.endsWith('.1'))
		)
			return 'Skip rest of section';
		return actions[condition.action].label;
	}

	function graphForGuide() {
		const nodes: Node[] = [];
		const edges: Edge[] = [];
		const continuations = new SvelteMap<string, string>();
		const continuing = new SvelteSet<string>();
		// Their arrows go to the next item in the main column, known after layout.
		const routeKeepers: { rule: Condition; questionId: string; label: string }[] = [];
		const references = new SvelteMap<string, { source: string; target: string; rules: string[] }>();
		for (const { question } of entries) {
			const fork = forks.get(question.id);
			for (const rule of question.conditions) {
				const folded = !!fork && foldedRuleIds.has(rule.id);
				const continuation = folded ? undefined : destination(question.id, rule);
				if (continuation) continuations.set(rule.id, continuation.label);
				if (continuation) continuing.add(rule.id);
				if (continuation && keepsRoute(rule, question.id)) {
					routeKeepers.push({ rule, questionId: question.id, label: continuation.label });
				} else if (continuation) {
					const entersBefore = phases.get(continuation.id)?.before.length;
					edges.push({
						id: `continue-${rule.id}`,
						source: `rule-${rule.id}`,
						// Arriving at alternatives is arriving at their fork.
						target:
							forks.get(continuation.id)?.id ??
							(entersBefore ? `before-${continuation.id}` : continuation.id),
						sourceHandle: 'continuation-out',
						targetHandle: 'continuation-in',
						type: 'continuation',
						data: { rules: [rule.id] },
						...actionEdge(rule.action),
						ariaLabel: continuation.label
					});
				}
				for (const source of new Set(rule.blocks.map((b) => b.question_context.questionId))) {
					if (!questionIndex.has(source) || source === question.id) continue;
					// The answer that decides between alternatives is read by their fork.
					// A condition beside its question reads into the question: a line to the
					// card itself would cross the question.
					const phase = phaseOf(rule, question.id);
					const target = folded
						? fork.id
						: phase === 'during'
							? question.id
							: `${phase}-${question.id}`;
					const id = `dependency-${source}-${target}`;
					const reference = references.get(id) ?? { source, target, rules: [] };
					reference.rules.push(rule.id);
					references.set(id, reference);
				}
			}
		}
		for (const [id, reference] of references) {
			edges.push({
				id,
				source: reference.source,
				target: reference.target,
				sourceHandle: 'dependency-out',
				targetHandle: 'dependency-in',
				type: 'dependency',
				data: { rules: reference.rules },
				style: dependencyStyle(),
				markerEnd: { type: MarkerType.ArrowClosed, color: '#7c3aed' },
				ariaLabel: 'Reads an answer from another question'
			});
		}

		// Reserve enough columns for the widest fork. `placeLanes` shifts everything
		// right afterwards, to make room for the dependency lanes.
		const columns = Math.max(1, ...[...forks.values()].map((fork) => fork.sides.length));
		// The guide runs down the centre line, alternatives evenly either side of it.
		const spineX = ((columns - 1) * COLUMN) / 2;
		nodes.push({
			id: 'introduction',
			type: 'guide',
			...detailsTrigger,
			ariaLabel: 'Introduction',
			position: { x: spineX, y: 0 },
			data: { kind: 'start', label: 'Introduction', jumpId: 'introduction' }
		});
		let y = 110;
		// Where guide order continues from: after alternatives, either of them.
		let previous = ['introduction'];
		const firstQuestionY = 104;
		function nextStep(id: string) {
			for (const source of previous) {
				edges.push({
					id: `next-${source}-${id}`,
					source,
					target: id,
					// Joining from an alternative steps in to the centre line.
					...(previous.length > 1
						? { type: 'branch', data: { bend: 'target' } }
						: { type: 'straight' }),
					ariaLabel: `Guide order from ${guideLabel(source)} to ${guideLabel(id)}`
				});
			}
			previous = [id];
		}
		// Cards in one phase sit in a single stack. Its guide-order handles span
		// the entire stack, so the diagram never implies precedence between peers.
		const ruleGap = 8;
		const groupInset = (rules: Condition[]) => (rules.length > 1 ? 8 : 0);
		const groupHeight = (rules: Condition[]) =>
			rules.reduce((sum, rule) => sum + ruleHeight(rule), 0) +
			(rules.length - 1) * ruleGap +
			2 * groupInset(rules);
		const phaseSpace = (rules: Condition[]) => (rules.length ? groupHeight(rules) + 48 : 0);
		// Cards beside a question start below its top, so that arrows arriving at
		// the question pass above them.
		const duringDrop = 28;
		const questionSpace = (during: Condition[]) =>
			Math.max(148, during.length ? duringDrop + groupHeight(during) + 48 : 0);
		const rowHeight = (question: GuideQuestion) => {
			const { before, during, after } = phases.get(question.id)!;
			return phaseSpace(before) + questionSpace(during) + phaseSpace(after);
		};
		for (const [sectionIndex, section] of sections.entries()) {
			const sectionQuestions = questions[section.id] ?? [];
			const sectionId = `section-${section.id}`;
			// A row is one question, or alternatives side by side under their fork.
			const rows = sectionQuestions.flatMap(
				(question): { questions: GuideQuestion[]; fork?: Fork }[] => {
					const fork = forks.get(question.id);
					if (!fork) return [{ questions: [question], fork }];
					return fork.sides[0] === question ? [{ questions: fork.sides, fork }] : [];
				}
			);
			const heightOf = (current: (typeof rows)[number]) =>
				(current.fork ? FORK_GAP + (current === rows.at(-1) ? 0 : FORK_TAIL) : 0) +
				Math.max(...current.questions.map(rowHeight));
			const height = firstQuestionY + 20 + rows.reduce((sum, row) => sum + heightOf(row), 0);
			nodes.push({
				id: sectionId,
				type: 'section',
				position: { x: 0, y },
				data: {
					label: title(pick(section.description, languages), `Section ${sectionIndex + 1}`),
					questionCount: sectionQuestions.length,
					number: sectionIndex + 1
				},
				// `placeLanes` adds the width.
				style: `height: ${height}px`,
				selectable: false,
				focusable: false
			});
			let row = firstQuestionY;
			for (const current of rows) {
				const { fork } = current;
				let top = row;
				if (fork) {
					const text = forkText(fork);
					nodes.push({
						id: fork.id,
						type: 'guide',
						...detailsTrigger,
						ariaLabel: guideLabel(fork.id),
						parentId: sectionId,
						position: { x: spineX, y: row },
						data: {
							kind: 'fork',
							eyebrow: `Alternatives · ${text.source} decides`,
							label: text.choice,
							meta: text.exception || undefined,
							cardClass: 'border-teal-300 bg-teal-50 text-teal-950',
							dependencyHandles: 'in',
							ruleIds: Object.values(fork.rules).map(({ id }) => id)
						}
					});
					nextStep(fork.id);
					top += FORK_GAP;
				}
				for (const [side, question] of current.questions.entries()) {
					const entry = questionIndex.get(question.id);
					const item = question.survey_item;
					const optionCount = item && 'options' in item ? item.options.length : undefined;
					const { before, during } = phases.get(question.id)!;
					const x = fork ? spineX + (side - (current.questions.length - 1) / 2) * COLUMN : spineX;
					const questionY = top + phaseSpace(before);
					const branch = fork ? askedIf(fork.rules[question.id]) : undefined;
					nodes.push({
						id: question.id,
						type: 'guide',
						...detailsTrigger,
						ariaLabel: guideLabel(question.id),
						parentId: sectionId,
						position: { x, y: questionY },
						data: {
							kind: 'question',
							eyebrow: entry?.number,
							label: title(pick(question.main_question, languages), 'Untitled question'),
							survey: item
								? `${item.type === 'radio' ? 'Single choice' : item.type === 'checkbox' ? 'Multiple choice' : (item.type?.replaceAll('_', ' ') ?? 'Survey')}${optionCount ? ` · ${optionCount} options` : ''}`
								: undefined,
							branch,
							// Lines to a question's left side would cross its left neighbour.
							dependencyHandles: side === 0 ? (during.length ? 'both' : 'out') : undefined,
							during: during.length > 0,
							jumpId: question.id
						}
					});
					if (fork) {
						edges.push({
							id: `branch-${question.id}`,
							source: fork.id,
							target: question.id,
							type: 'branch',
							data: { rules: [fork.rules[question.id].id] },
							ariaLabel: `${branch}: ${guideLabel(question.id)}`
						});
					} else {
						if (before.length) nextStep(`before-${question.id}`);
						nextStep(question.id);
					}
					for (const phase of ['before', 'during', 'after'] as const) {
						const rules = phases.get(question.id)![phase];
						if (!rules.length) continue;
						const groupId = `${phase}-${question.id}`;
						const inset = groupInset(rules);
						const position = {
							before: { x: x - inset, y: top },
							during: { x: x + CARD_WIDTH + DURING_GAP, y: questionY + duringDrop },
							after: { x: x - inset, y: questionY + questionSpace(during) }
						}[phase];
						const size = { width: CARD_WIDTH + 2 * inset, height: groupHeight(rules) };
						nodes.push({
							id: groupId,
							type: 'conditions',
							parentId: sectionId,
							position,
							style: `width: ${size.width}px; height: ${size.height}px`,
							selectable: false,
							focusable: false,
							data: { grouped: rules.length > 1, beside: phase === 'during', ...size }
						});
						if (phase === 'during') {
							edges.push({
								id: `during-${question.id}`,
								source: question.id,
								target: groupId,
								sourceHandle: 'during-out',
								targetHandle: 'during-in',
								type: 'straight',
								data: { rules: rules.map(({ id }) => id) },
								style: actionEdge('skip_probes').style,
								markerEnd: undefined,
								ariaLabel: guideLabel(groupId)
							});
						}
						if (phase === 'after') {
							previous = [question.id];
							nextStep(groupId);
						}
						let ruleTop = inset;
						for (const condition of rules) {
							const id = `rule-${condition.id}`;
							nodes.push({
								id,
								type: 'guide',
								...detailsTrigger,
								ariaLabel: `${entry?.number} · ${outcomeName(condition, question.id)}`,
								parentId: groupId,
								position: { x: inset, y: ruleTop },
								data: {
									kind: condition.action === 'end_interview' ? 'end' : 'action',
									eyebrow: outcomeName(condition, question.id),
									label: shortCondition(condition) || 'No checks configured',
									meta: continuations.get(condition.id),
									continues: continuing.has(condition.id)
										? phase === 'during'
											? besideExit(question.id, condition)
											: 'right'
										: undefined,
									cardClass: actions[condition.action].cardClass,
									ruleId: condition.id
								}
							});
							ruleTop += ruleHeight(condition) + ruleGap;
						}
					}
				}
				if (fork)
					previous = fork.sides.map(({ id }) =>
						phases.get(id)!.after.length ? `after-${id}` : id
					);
				row += heightOf(current);
			}
			y += height + 54;
		}
		nodes.push({
			id: 'outro',
			type: 'guide',
			...detailsTrigger,
			ariaLabel: 'Outro',
			position: { x: spineX, y },
			data: { kind: 'outro', label: 'Outro', jumpId: 'outro' }
		});
		nextStep('outro');
		// A rule that keeps the route continues where guide order does after its
		// question. One checked after the answer also passes the after-answer
		// conditions it is checked with.
		for (const { rule, questionId, label } of routeKeepers) {
			const from =
				afterAnswer(rule, questionId) && phases.get(questionId)!.after.length
					? `after-${questionId}`
					: questionId;
			const next = edges.find(({ id, source }) => source === from && id.startsWith('next-'));
			if (!next) continue;
			const exit = phaseOf(rule, questionId) === 'during' && besideExit(questionId, rule);
			edges.push({
				id: `continue-${rule.id}`,
				source: `rule-${rule.id}`,
				target: next.target,
				sourceHandle: 'continuation-out',
				targetHandle: 'continuation-in',
				type: exit ? 'beside' : 'continuation',
				data: { rules: [rule.id], question: questionId, down: exit === 'bottom' },
				...actionEdge(rule.action),
				ariaLabel: label
			});
		}
		placeLanes(nodes, edges);
		return { nodes, edges };
	}

	const CARD_WIDTH = 232;
	const DURING_GAP = 48;
	// Cards are as tall as their content. The layout stacks them by their rendered
	// heights, and until a card has been measured, by a guess at it.
	const cardHeights = new SvelteMap<string, number>();
	setCardHeightReporter((id, height) => {
		if (cardHeights.get(id) !== height) cardHeights.set(id, height);
	});
	const ESTIMATED_HEIGHTS: Record<string, number> = {
		end: 60,
		action: 80,
		start: 40,
		outro: 40,
		fork: 88,
		question: 96
	};
	const ruleHeight = (rule: Condition) =>
		cardHeights.get(`rule-${rule.id}`) ??
		ESTIMATED_HEIGHTS[rule.action === 'end_interview' ? 'end' : 'action'];
	// Room between the cards and the first lane on either side, and between lanes.
	const CONTINUATION_GAP = 52;
	const DEPENDENCY_GAP = 40;
	const LANE_SPACING = 24;

	// Places every lane edge's vertical run and sizes the sections around them.
	// A lane clears only the cards beside its own run, so a short arrow stays
	// short wherever a fork widens the guide. Shorter lanes are placed first,
	// and any lane they overlap goes outside them: an arrow never crosses one it
	// encloses.
	function placeLanes(nodes: Node[], edges: Edge[]) {
		type Box = { left: number; right: number; top: number; bottom: number };
		const boxes = new SvelteMap<string, Box>();
		// The cards in the guide's columns; condition cards are inside their groups.
		const cards: Box[] = [];
		const types = new SvelteMap(nodes.map((node) => [node.id, node.type]));
		for (const node of nodes) {
			const parent = node.parentId ? boxes.get(node.parentId) : undefined;
			const left = (parent?.left ?? 0) + node.position.x;
			const top = (parent?.top ?? 0) + node.position.y;
			const data = node.data as { width?: number; height?: number; kind?: string };
			const width = node.type === 'section' ? 0 : (data.width ?? CARD_WIDTH);
			const height =
				data.height ?? cardHeights.get(node.id) ?? ESTIMATED_HEIGHTS[data.kind ?? ''] ?? 0;
			const box = { left, top, right: left + width, bottom: top + height };
			boxes.set(node.id, box);
			const parentType = node.parentId ? types.get(node.parentId) : undefined;
			if (node.type !== 'section' && parentType !== 'conditions') cards.push(box);
		}

		type Lane = { edge: Edge; top: number; bottom: number; base: number; x: number };
		function nest(lanes: Lane[], side: 1 | -1, gap: number) {
			const placed: Lane[] = [];
			for (const lane of lanes.sort((a, b) => a.bottom - a.top - (b.bottom - b.top))) {
				lane.x = lane.base + side * gap;
				for (const other of placed) {
					if (other.top < lane.bottom && lane.top < other.bottom)
						lane.x = side * Math.max(side * lane.x, side * other.x + LANE_SPACING);
				}
				placed.push(lane);
			}
			return placed;
		}
		function lanesOf(type: string, side: 1 | -1) {
			return edges.flatMap((edge): Lane[] => {
				const source = boxes.get(edge.source);
				const target = boxes.get(edge.target);
				if (edge.type !== type || !source || !target) return [];
				// Where the arrow leaves and arrives (GuideFlowNode's handles).
				const from =
					side > 0
						? (source.top + source.bottom) / 2
						: source.top + (source.bottom - source.top) / 3;
				const to = side > 0 ? target.top + 12 : (target.top + target.bottom) / 2;
				const top = Math.min(from, to);
				const bottom = Math.max(from, to);
				const beside = cards.filter((card) => card.top < bottom && card.bottom > top);
				const base =
					side > 0
						? Math.max(source.right, target.right, ...beside.map((card) => card.right))
						: Math.min(source.left, target.left, ...beside.map((card) => card.left));
				return [{ edge, top, bottom, base, x: base }];
			});
		}
		const continuations = nest(lanesOf('continuation', 1), 1, CONTINUATION_GAP);
		const dependencies = nest(lanesOf('dependency', -1), -1, DEPENDENCY_GAP);

		// Shift the guide right, clear of the section's edge and its dependency lanes.
		const shift = Math.max(
			44 - Math.min(...cards.map((card) => card.left)),
			40 - Math.min(Infinity, ...dependencies.map((lane) => lane.x))
		);
		for (const node of nodes) {
			const parentType = node.parentId ? types.get(node.parentId) : 'section';
			if (node.type !== 'section' && parentType === 'section')
				node.position = { ...node.position, x: node.position.x + shift };
		}
		for (const lane of [...continuations, ...dependencies])
			lane.edge.data = { ...lane.edge.data, laneX: lane.x + shift };
		// An arrow from above another card beside a question runs down the gap
		// next to the question.
		for (const edge of edges) {
			const question =
				edge.type === 'beside' && !edge.data?.down && boxes.get(String(edge.data?.question));
			if (question) edge.data = { ...edge.data, laneX: question.right + DURING_GAP / 2 + shift };
		}
		const width = Math.max(
			Math.max(...cards.map((card) => card.right)) + shift + 64,
			...continuations.map((lane) => lane.x + shift + 48)
		);
		for (const node of nodes) {
			if (node.type === 'section') node.style = `width: ${width}px; ${node.style}`;
		}
	}

	let graph = $derived(graphForGuide());

	function edgeRuleIds(edge: Edge): string[] {
		return (edge.data?.rules as string[] | undefined) ?? [];
	}

	function focusRules(ruleIds: string[]) {
		const relatedEdges = graph.edges.filter((edge) =>
			edgeRuleIds(edge).some((id) => ruleIds.includes(id))
		);
		viewport?.focus(
			[
				...new Set([
					...selectedRules.map(({ question }) => question.id),
					...selectedRules
						.filter(({ condition }) => !foldedRuleIds.has(condition.id))
						.map(({ condition }) => `rule-${condition.id}`),
					...relatedEdges.flatMap(({ source, target }) => [source, target])
				])
			],
			relatedEdges.some(({ type }) => type === 'dependency')
		);
	}

	async function openDetails(event: MouseEvent | TouchEvent, selection: Details) {
		const target = event.currentTarget;
		const sidebar = document.getElementById(detailsId);
		// Moving on from inside the panel keeps what opened it, to return focus to.
		if (!(target instanceof Node && sidebar?.contains(target))) {
			opener = target instanceof HTMLElement || target instanceof SVGElement ? target : undefined;
		}
		details = selection;

		// Fit once the panel is laid out: below the canvas it shrinks it, over it it covers part of it.
		await tick();
		if (details !== selection) return;
		sidebar?.scrollTo(0, 0);
		if (selection.kind === 'rules') {
			focusRules(selection.ids);
		} else if (selection.kind === 'order') {
			viewport?.focus([selection.source, selection.target], false);
		} else {
			viewport?.focus([selection.id], false);
		}
		if (event instanceof MouseEvent && event.detail === 0) {
			sidebar?.focus({ preventScroll: true });
		}
	}

	function selectNode(node: Node, event: MouseEvent | TouchEvent) {
		const { ruleId, ruleIds, jumpId } = node.data;
		if (Array.isArray(ruleIds)) {
			void openDetails(event, { kind: 'rules', ids: ruleIds });
		} else if (typeof ruleId === 'string') {
			void openDetails(event, { kind: 'rules', ids: [ruleId] });
		} else if (typeof jumpId === 'string') {
			void openDetails(event, { kind: 'guide', id: jumpId });
		} else {
			// A section's frame is background, like the pane around it.
			closeDetails(false);
		}
	}

	function selectEdge(edge: Edge, event: MouseEvent) {
		const ids = edgeRuleIds(edge);
		if (ids.length) {
			void openDetails(event, { kind: 'rules', ids });
		} else {
			void openDetails(event, { kind: 'order', source: edge.source, target: edge.target });
		}
	}

	function closeDetails(restoreFocus = true) {
		details = undefined;
		if (restoreFocus) opener?.focus({ preventScroll: true });
		opener = undefined;
	}

	$effect(() => {
		if (details?.kind === 'rules') {
			const live = selectedRules.map(({ condition }) => condition.id);
			if (live.length !== details.ids.length) {
				if (live.length) details = { kind: 'rules', ids: live };
				else closeDetails(false);
			}
		} else if (details?.kind === 'guide') {
			const selection = details;
			if (!graph.nodes.some(({ id }) => id === selection.id)) closeDetails(false);
		} else if (details?.kind === 'order') {
			const selection = details;
			if (
				!graph.edges.some(
					({ source, target }) => source === selection.source && target === selection.target
				)
			)
				closeDetails(false);
		}
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && details) {
			// Handle Escape before Svelte Flow blurs the selected node.
			event.preventDefault();
			event.stopPropagation();
			closeDetails();
			return;
		}
		if (event.key !== 'Enter' && event.key !== ' ') return;
		const target = event.target;
		if (!(target instanceof Element) || target.getAttribute('aria-controls') !== detailsId) return;
		event.preventDefault();
		event.stopPropagation();
		target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	}

	function guideLabel(id: string) {
		const phaseLabels = {
			before: 'Before asking',
			during: 'While asking',
			after: 'After answering'
		} as const;
		for (const [phase, label] of Object.entries(phaseLabels)) {
			if (id.startsWith(`${phase}-`)) {
				const owner = questionIndex.get(id.slice(phase.length + 1));
				if (owner) return `${label} ${owner.number}`;
			}
		}
		if (id === 'introduction') return 'Introduction';
		if (id === 'outro') return 'Outro';
		const fork = [...forks.values()].find((candidate) => candidate.id === id);
		if (fork) {
			const { source, choice } = forkText(fork);
			return `Alternatives · ${choice}, by the answer to ${source}`;
		}
		const entry = questionIndex.get(id);
		if (!entry) return 'Question';
		return `${entry.number} · ${title(pick(entry.question.main_question, languages), 'Untitled question')}`;
	}

	let guideId = $derived(details?.kind === 'guide' ? details.id : undefined);
	let selectedQuestion = $derived(guideId ? questionIndex.get(guideId)?.question : undefined);
	// The rules on a selected question's paths: its own, those reading its answer,
	// and those whose arrow lands on it.
	let questionPaths = $derived.by(() => {
		if (!selectedQuestion) return undefined;
		const { id } = selectedQuestion;
		// Arriving at alternatives is arriving at their fork.
		const arrivals = new Set([id, forks.get(id)?.sides[0].id ?? id]);
		const rules = entries.flatMap((entry) =>
			entry.question.conditions.map((condition) => ({ ...entry, condition }))
		);
		return {
			own: rules.filter(({ question }) => question.id === id),
			readBy: rules.filter(
				({ question, condition }) =>
					question.id !== id &&
					condition.blocks.some((block) => block.question_context.questionId === id)
			),
			arriving: rules.filter(
				({ question, condition }) =>
					!foldedRuleIds.has(condition.id) &&
					arrivals.has(destination(question.id, condition)?.id ?? '')
			)
		};
	});

	// What a selection lights up; everything else carrying a rule fades. A rule on a
	// selected question's path shows in full, apart from lanes from other questions
	// to a rule that only reads or lands on it.
	let highlight = $derived.by(() => {
		if (selectedRuleIds.length)
			return { full: new Set(selectedRuleIds), partial: new Set<string>() };
		if (!questionPaths) return undefined;
		const { own, readBy, arriving } = questionPaths;
		const ids = (rules: typeof own) => rules.map(({ condition }) => condition.id);
		const full = new Set(ids(own));
		const partial = new Set([...ids(readBy), ...ids(arriving)]);
		if (!full.size && !partial.size) return undefined;
		return { full, partial, questionId: selectedQuestion?.id };
	});

	let shownGraph = $derived.by(() => {
		if (!highlight) return graph;
		const { full, partial, questionId } = highlight;
		const lit = (ids: string[]) => ids.some((id) => full.has(id) || partial.has(id));
		const edges = graph.edges.map((edge) => {
			const ids = edgeRuleIds(edge);
			if (!ids.length) return edge;
			const active =
				ids.some((id) => full.has(id)) ||
				(ids.some((id) => partial.has(id)) &&
					(edge.type !== 'dependency' || edge.source === questionId));
			if (edge.type === 'dependency') return { ...edge, style: dependencyStyle(active) };
			const style = [edge.style, `opacity: ${active ? 1 : 0.15}`].filter(Boolean).join('; ');
			return { ...edge, style };
		});
		const nodes = graph.nodes.map((node) => {
			const { ruleId, ruleIds } = node.data;
			const ids =
				typeof ruleId === 'string' ? [ruleId] : Array.isArray(ruleIds) ? ruleIds : undefined;
			return !ids || lit(ids) ? node : { ...node, style: 'opacity: 0.4' };
		});
		return { nodes, edges };
	});

	let guideText = $derived(
		guideId === 'introduction' || guideId === 'outro' ? pick(messages?.[guideId], languages) : ''
	);
	// The fork whose conditions are exactly the ones shown.
	let selectedFork = $derived(
		selectedRuleIds.length >= 2
			? [...forks.values()].find(
					(fork) =>
						Object.keys(fork.rules).length === selectedRuleIds.length &&
						Object.values(fork.rules).every(({ id }) => selectedRuleIds.includes(id))
				)
			: undefined
	);
	let detailsTitle = $derived(
		guideId
			? guideLabel(guideId)
			: details?.kind === 'order'
				? 'Guide order'
				: selectedFork
					? `Alternatives · ${forkText(selectedFork).source} decides`
					: selectedRules.length === 1
						? `${selectedRules[0].number} · ${outcomeName(selectedRules[0].condition, selectedRules[0].question.id)}`
						: 'Conditional actions'
	);

	// The header edits the one question everything shown belongs to; several rules from
	// different questions each get their own edit button instead.
	let jumpTarget = $derived.by(() => {
		if (guideId) return guideId;
		const ids = new Set(selectedRules.map(({ question }) => question.id));
		return ids.size === 1 ? [...ids][0] : undefined;
	});

	function jumpToEditor(id: string) {
		closeDetails(false);
		onjump?.(id);
	}
</script>

{#snippet legendArrow(dashed: boolean)}
	<span class="inline-flex shrink-0 items-center" aria-hidden="true">
		<span class={['w-3 border-t border-current', dashed && 'border-dashed']}></span>
		<span class="border-y-[3px] border-l-4 border-y-transparent border-l-current"></span>
	</span>
{/snippet}

<section
	class="@container overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
	aria-label="Interview flow viewer"
>
	<header
		class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4"
	>
		<h2 class="font-semibold text-gray-800">Interview flow</h2>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
			<span class="inline-flex items-center gap-1.5">
				{@render legendArrow(false)} Guide order
			</span>
			<span class="inline-flex items-center gap-1.5 text-violet-800">
				{@render legendArrow(true)} Reads another answer
			</span>
			<div
				class="flex flex-wrap items-center gap-x-3 gap-y-1"
				role="group"
				aria-label="Conditional action colors"
			>
				{#each Object.values(actions) as { label, cardClass, color } (label)}
					<span class="inline-flex items-center gap-1.5">
						<span
							class={['h-3 w-4 shrink-0 rounded-sm border-2', cardClass]}
							style:border-color={color}
							aria-hidden="true"
						></span>
						{label}
					</span>
				{/each}
			</div>
		</div>
	</header>
	<div
		class="relative flex h-[min(65vh,42rem)] flex-col"
		role="group"
		aria-label="Flow and details"
		onkeydowncapture={handleKeydown}
	>
		<div class="min-h-0 min-w-0 flex-1 bg-gray-50" role="group" aria-label="Flow diagram">
			<SvelteFlow
				nodes={shownGraph.nodes}
				edges={shownGraph.edges}
				{nodeTypes}
				{edgeTypes}
				minZoom={0.01}
				maxZoom={1.75}
				nodesDraggable={false}
				nodesConnectable={false}
				deleteKey={[]}
				zoomOnScroll={false}
				defaultEdgeOptions={{ markerEnd: arrow, zIndex: 1, ...detailsTrigger }}
				proOptions={{ hideAttribution: true }}
				forceColorMode="light"
				onnodeclick={({ node, event }) => selectNode(node, event)}
				onedgeclick={({ edge, event }) => selectEdge(edge, event)}
				onpaneclick={() => closeDetails(false)}
			>
				<GuideFlowViewport bind:this={viewport} overlayId={detailsId} />
				<Background variant={BackgroundVariant.Dots} gap={18} size={1} bgColor="#f9fafb" />
				<Controls showLock={false} fitViewOptions={FIT_OPTIONS} />
				<MiniMap
					pannable
					zoomable
					nodeColor={(node) =>
						node.type === 'section' ? '#ddd6fe' : node.data.kind === 'end' ? '#fda4af' : '#94a3b8'}
				/>
			</SvelteFlow>
		</div>
		{@render detailsPanel()}
	</div>
</section>

{#snippet editorJump(id: string, size = 'size-8')}
	{#if onjump}
		{@const label =
			id === 'introduction' || id === 'outro' ? 'Edit message in guide' : 'Edit question in guide'}
		<button
			class={[
				'grid shrink-0 place-items-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
				size
			]}
			aria-label={label}
			title={label}
			onclick={() => jumpToEditor(id)}
		>
			<i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
		</button>
	{/if}
{/snippet}

{#snippet ruleBreakdown(questionId: string, condition: Condition)}
	<p class="mb-2 text-xs text-gray-500">
		{afterAnswer(condition, questionId)
			? 'Checked after this question’s main answer.'
			: 'Checked before this question is asked.'}
	</p>
	{#if questionById(questionId)?.question.conditions.some((other) => other.action !== condition.action && afterAnswer(other, questionId) === afterAnswer(condition, questionId))}
		<p class="mb-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
			If several rules fire at the same time, only the strongest action runs: End interview → Skip
			section → Skip question → Skip probes.
		</p>
	{/if}
	{@const blocks = conditionBlocks(condition)}
	{@const action = actions[condition.action]}
	<div>
		<h5 class="mb-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">When</h5>
		{#if !blocks.length}
			<p class="text-gray-500 italic">No checks configured</p>
		{/if}
		<ol class="space-y-1.5">
			{#each blocks as block, index (index)}
				{#if block.combine}
					<li class="flex items-center gap-2" aria-label={block.combine}>
						<span class="h-px w-3 bg-gray-300"></span>
						<span
							class="rounded-full bg-gray-200 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-gray-700"
						>
							{block.combine}
						</span>
						<span class="h-px flex-1 bg-gray-300"></span>
					</li>
				{/if}
				<li class="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
					<p class="flex flex-wrap items-center gap-x-1.5 text-xs text-gray-500">
						<span class="font-semibold text-gray-700">{block.number ?? '?'}</span>
						<span aria-hidden="true">·</span>
						<span>{block.part}</span>
					</p>
					<p class="mt-0.5 font-medium text-gray-900">{block.name}</p>
					<div class="mt-2 flex flex-wrap items-center gap-1.5">
						{#if block.sharedVerb}
							<span class="text-gray-600">{block.sharedVerb}</span>
						{/if}
						{#if block.groupNegated}
							<span
								class="rounded bg-rose-100 px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wide text-rose-800"
							>
								NOT
							</span>
							{#if block.checks.length > 1 || block.exclusive}
								<span class="-mr-1 text-base text-gray-400" aria-hidden="true">(</span>
							{/if}
						{/if}
						{#each block.checks as check, checkIndex (checkIndex)}
							{#if check.combine}
								<span class="text-[0.65rem] font-semibold tracking-wide text-gray-500">
									{check.combine}
								</span>
							{/if}
							{#if !block.sharedVerb}
								<span class="text-gray-600">{check.verb}</span>
							{/if}
							<span
								class="rounded-md border border-gray-300 bg-white px-1.5 py-0.5 font-medium text-gray-900"
							>
								{quoted(check)}
							</span>
						{:else}
							<span class="text-gray-500 italic">No checks configured</span>
						{/each}
						{#if block.exclusive && block.checks.length}
							<span class="text-gray-600">and nothing else</span>
						{/if}
						{#if block.groupNegated && (block.checks.length > 1 || block.exclusive)}
							<span class="-ml-1 text-base text-gray-400" aria-hidden="true">)</span>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	</div>
	<div>
		<h5 class="mb-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">Then</h5>
		<div
			class={['flex items-center gap-2 rounded-lg border-2 px-3 py-2', action.cardClass]}
			style:border-color={action.color}
		>
			<span class="font-semibold">{outcomeName(condition, questionId)}</span>
			<i class="fa-solid fa-arrow-right text-xs opacity-60" aria-hidden="true"></i>
			<span>{destination(questionId, condition)?.label ?? 'Interview ends'}</span>
		</div>
	</div>
{/snippet}

{#snippet pathList(
	heading: string,
	rules: { number: string; question: GuideQuestion; condition: Condition }[]
)}
	{#if rules.length}
		<div>
			<h4 class="mb-1.5 font-semibold text-gray-900">{heading}</h4>
			<ul class="space-y-1.5">
				{#each rules as { number, question, condition } (condition.id)}
					{@const action = actions[condition.action]}
					<li>
						<button
							class={[
								'w-full rounded-lg border-l-4 px-3 py-1.5 text-left hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
								action.cardClass
							]}
							style:border-left-color={action.color}
							onclick={(event) => openDetails(event, { kind: 'rules', ids: [condition.id] })}
						>
							<span class="block text-xs font-semibold">
								{number} · {outcomeName(condition, question.id)}
							</span>
							<span class="block whitespace-pre-line">
								{shortCondition(condition) || 'No checks configured'}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

{#snippet detailsPanel()}
	<aside
		id={detailsId}
		aria-labelledby={`${detailsId}-title`}
		hidden={!details}
		tabindex="-1"
		class="max-h-[45%] shrink-0 overflow-y-auto border-t border-gray-200 bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary @3xl:absolute @3xl:top-[15px] @3xl:right-[15px] @3xl:z-10 @3xl:max-h-[calc(100%-12rem)] @3xl:w-[clamp(17rem,30cqw,23rem)] @3xl:rounded-xl @3xl:border @3xl:shadow-lg"
	>
		<!-- Over the canvas the panel stops above the minimap (150px + 15px margin) in the corner. -->
		<div class="flex items-start gap-1 border-b border-gray-200 py-4 pr-3 pl-5">
			<h3 id={`${detailsId}-title`} class="mr-auto pt-1 font-semibold break-words text-gray-900">
				{detailsTitle}
			</h3>
			{#if jumpTarget}
				{@render editorJump(jumpTarget)}
			{/if}
			<button
				class="grid size-8 shrink-0 place-items-center rounded-full text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
				aria-label="Close details"
				onclick={() => closeDetails()}
			>
				<i class="fa-solid fa-xmark" aria-hidden="true"></i>
			</button>
		</div>
		<div class="px-5 py-4 text-sm break-words text-gray-700">
			{#if guideId}
				{@const item = selectedQuestion?.survey_item}
				{@const probes =
					selectedQuestion?.probes.map((probe) => pick(probe, languages)).filter(Boolean) ?? []}
				<div class="space-y-4">
					{#if item && 'options' in item && item.options.length}
						<div>
							<h4 class="mb-1 font-semibold text-gray-900">Answer options</h4>
							<ul class="list-disc space-y-1 pl-5">
								{#each item.options as option (option.id)}
									<li>{pick(option.text, languages) || 'Blank option'}</li>
								{/each}
							</ul>
						</div>
					{/if}
					{#if probes.length}
						<div>
							<h4 class="mb-1 font-semibold text-gray-900">Probes</h4>
							<ul class="list-disc space-y-1 pl-5">
								{#each probes as probe, index (index)}
									<li class="whitespace-pre-line">{probe}</li>
								{/each}
							</ul>
						</div>
					{/if}
					{#if questionPaths}
						{@render pathList('Conditions', questionPaths.own)}
						{@render pathList('Answer read by', questionPaths.readBy)}
						{@render pathList('Arrived at from', questionPaths.arriving)}
					{/if}
					{#if !selectedQuestion}
						<p class="whitespace-pre-line">{guideText || 'No message configured'}</p>
					{/if}
				</div>
			{:else if details?.kind === 'order'}
				<dl class="space-y-3">
					<div>
						<dt class="font-semibold text-gray-900">From</dt>
						<dd>{guideLabel(details.source)}</dd>
					</div>
					<div>
						<dt class="font-semibold text-gray-900">Next</dt>
						<dd>{guideLabel(details.target)}</dd>
					</div>
				</dl>
			{:else}
				{#if selectedFork}
					{@const text = forkText(selectedFork)}
					<p class="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-teal-950">
						Respondents are asked {text.exhaustive ? 'one' : 'at most one'} of {text.alternatives},
						depending on their answer to {text.source}.
						{#if text.both}
							{#if selectedFork.sides.length === 2}
								If {text.both}, neither condition holds, and they are asked both.
							{:else}
								If {text.both}, more than one alternative may be asked.
							{/if}
						{/if}
					</p>
				{/if}
				{#each selectedRules as { number, question, condition } (condition.id)}
					<div class="space-y-3 border-gray-200 [&+div]:mt-4 [&+div]:border-t [&+div]:pt-4">
						{#if selectedRules.length > 1}
							<div class="flex items-start gap-1">
								<h4 class="mr-auto font-semibold text-gray-900">
									{number} · {outcomeName(condition, question.id)}
								</h4>
								{#if !jumpTarget}
									{@render editorJump(question.id, '-my-1 size-7')}
								{/if}
							</div>
						{/if}
						{@render ruleBreakdown(question.id, condition)}
					</div>
				{/each}
			{/if}
		</div>
	</aside>
{/snippet}
