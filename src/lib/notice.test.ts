import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { noticeText } from './notice';

describe('noticeText', () => {
	it('says only what the instance sends', () => {
		expect(noticeText({ usage: true, updates: true }, 'theca.rs')).toBe(
			m.statistics_notice_both({ target: 'theca.rs' })
		);
		expect(noticeText({ usage: false, updates: true }, 'theca.rs')).toBe(
			m.statistics_notice_updates({ target: 'theca.rs' })
		);
		expect(noticeText({ usage: true, updates: false }, 'theca.rs')).toBe(
			m.statistics_notice_usage({ target: 'theca.rs' })
		);
	});

	it('says nothing when nothing is sent', () => {
		expect(noticeText({ usage: false, updates: false }, 'theca.rs')).toBeUndefined();
	});

	it('names the address it sends to', () => {
		expect(noticeText({ usage: true, updates: true }, 'https://stats.example.org')).toContain(
			'https://stats.example.org'
		);
	});

	it('words the three cases differently', () => {
		const texts = new Set([
			noticeText({ usage: true, updates: true }, 'x'),
			noticeText({ usage: false, updates: true }, 'x'),
			noticeText({ usage: true, updates: false }, 'x')
		]);
		expect(texts.size).toBe(3);
	});
});
