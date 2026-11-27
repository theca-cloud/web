import { m } from '#lib/paraglide/messages.js';

/** What the instance sends, as it is in force (a setting on, and not forced off). */
export type Sends = { usage: boolean; updates: boolean };

/**
 * What the admin's notice says the instance sends to `target`: only what it really
 * sends, and nothing (no notice) when it sends nothing.
 */
export function noticeText(sends: Sends, target: string): string | undefined {
	if (sends.usage && sends.updates) return m.statistics_notice_both({ target });
	if (sends.updates) return m.statistics_notice_updates({ target });
	if (sends.usage) return m.statistics_notice_usage({ target });
	return undefined;
}
