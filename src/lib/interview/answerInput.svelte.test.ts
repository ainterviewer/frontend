import { describe, expect, it, vi } from 'vitest';

import { answerField, type AnswerInput } from './answerInput';

function interview(blockPaste: boolean) {
	return { blockPaste, onBlocked: vi.fn(), record: vi.fn() } satisfies AnswerInput;
}

function paste(field: HTMLElement, text: string): ClipboardEvent {
	const clipboardData = new DataTransfer();
	clipboardData.setData('text/plain', text);
	const event = new ClipboardEvent('paste', { clipboardData, cancelable: true, bubbles: true });
	field.dispatchEvent(event);
	return event;
}

function drop(field: HTMLElement, text: string): DragEvent {
	const dataTransfer = new DataTransfer();
	dataTransfer.setData('text/plain', text);
	const event = new DragEvent('drop', { dataTransfer, cancelable: true, bubbles: true });
	field.dispatchEvent(event);
	return event;
}

describe('answerField', () => {
	it('refuses pasting and dropping where the interview blocks it, and records the attempt', () => {
		const field = document.createElement('textarea');
		const input = interview(true);
		answerField(input)(field);

		expect(paste(field, 'copied answer').defaultPrevented).toBe(true);
		expect(drop(field, 'dragged').defaultPrevented).toBe(true);
		expect(input.onBlocked).toHaveBeenCalledTimes(2);
		expect(input.record.mock.calls).toEqual([
			['blocked_paste', { length: 13 }],
			['blocked_drop', { length: 7 }]
		]);
	});

	it('records the length of what is pasted or dropped, never the text', () => {
		const field = document.createElement('input');
		const input = interview(false);
		answerField(input)(field);

		expect(paste(field, 'twelve chars').defaultPrevented).toBe(false);
		drop(field, 'abc');

		expect(input.record.mock.calls).toEqual([
			['paste', { length: 12 }],
			['drop', { length: 3 }]
		]);
		expect(input.onBlocked).not.toHaveBeenCalled();
	});

	it('ignores a paste with no text, such as an image', () => {
		const field = document.createElement('textarea');
		const input = interview(true);
		answerField(input)(field);

		expect(paste(field, '').defaultPrevented).toBe(false);
		expect(input.onBlocked).not.toHaveBeenCalled();
	});

	it("turns off the browser's suggestions while blocking, and restores them after", () => {
		const field = document.createElement('input');
		field.setAttribute('autocomplete', 'name');
		const cleanup = answerField(interview(true))(field);

		expect(field.getAttribute('autocomplete')).toBe('off');
		cleanup?.();
		expect(field.getAttribute('autocomplete')).toBe('name');
	});

	it('does nothing outside a live interview', () => {
		const field = document.createElement('textarea');
		answerField(undefined)(field);

		expect(paste(field, 'text').defaultPrevented).toBe(false);
		expect(field.hasAttribute('autocomplete')).toBe(false);
	});
});
