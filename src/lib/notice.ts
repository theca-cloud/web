import { m } from '#lib/paraglide/messages.js';

/**
 * What the admin's notice has to tell: each part the instance sends (a setting on, and not
 * forced off) that no admin has seen yet.
 */
export type Sends = { usage: boolean; updates: boolean; errors: boolean };

/**
 * What the admin's notice says: the statistics to `target`, and the error reports (to the
 * project's, whatever `target` is: it is the statistics' collector), each only when it is in
 * `sends`, and nothing (no notice) when neither is.
 */
export function noticeText(sends: Sends, target: string): string | undefined {
	const parts = [statistics(sends, target), sends.errors ? m.error_reports_notice() : undefined];
	const said = parts.filter((part) => part !== undefined);
	return said.length > 0 ? said.join(' ') : undefined;
}

function statistics(sends: Sends, target: string): string | undefined {
	if (sends.usage && sends.updates) return m.statistics_notice_both({ target });
	if (sends.updates) return m.statistics_notice_updates({ target });
	if (sends.usage) return m.statistics_notice_usage({ target });
	return undefined;
}
