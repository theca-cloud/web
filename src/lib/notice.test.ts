import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { noticeText } from './notice';

const none = { usage: false, updates: false, errors: false };

describe('noticeText', () => {
	it('says only what the instance sends', () => {
		expect(noticeText({ ...none, usage: true, updates: true }, 'theca.rs')).toBe(
			m.statistics_notice_both({ target: 'theca.rs' })
		);
		expect(noticeText({ ...none, updates: true }, 'theca.rs')).toBe(
			m.statistics_notice_updates({ target: 'theca.rs' })
		);
		expect(noticeText({ ...none, usage: true }, 'theca.rs')).toBe(
			m.statistics_notice_usage({ target: 'theca.rs' })
		);
		expect(noticeText({ ...none, errors: true }, 'theca.rs')).toBe(m.error_reports_notice());
	});

	it('says nothing when nothing is sent', () => {
		expect(noticeText(none, 'theca.rs')).toBeUndefined();
	});

	it('names the address the statistics go to', () => {
		expect(
			noticeText({ ...none, usage: true, updates: true }, 'https://stats.example.org')
		).toContain('https://stats.example.org');
	});

	it('words the cases differently', () => {
		const texts = new Set([
			noticeText({ ...none, usage: true, updates: true }, 'x'),
			noticeText({ ...none, updates: true }, 'x'),
			noticeText({ ...none, usage: true }, 'x'),
			noticeText({ ...none, errors: true }, 'x')
		]);
		expect(texts.size).toBe(4);
	});

	it('says both when the instance sends both, the statistics first', () => {
		const text = noticeText({ usage: true, updates: true, errors: true }, 'theca.rs');
		expect(text).toBe(
			`${m.statistics_notice_both({ target: 'theca.rs' })} ${m.error_reports_notice()}`
		);
	});
});
