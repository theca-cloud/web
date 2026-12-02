// The browser SDK, a module of its own so that the page downloads it (a chunk named after this
// file) only while the instance sends error reports: `reporting.ts` imports it on that condition.
import * as Sentry from '@sentry/browser';
import { page } from '$app/state';
import { cleaned } from '#lib/report.js';

/**
 * A DSN of the right shape and nothing else: the SDK posts to the instance (`tunnel`), which
 * ignores the DSN of what it relays and sends to its own project's.
 */
const dsn = 'https://00000000000000000000000000000000@theca.invalid/1';

/** Starts the SDK: unhandled errors and rejections only, no breadcrumbs, no sessions, no timings. */
export function start(): void {
	Sentry.init({
		dsn,
		tunnel: '/api/v1/error-reports',
		defaultIntegrations: false,
		integrations: [Sentry.globalHandlersIntegration(), Sentry.dedupeIntegration()],
		sendClientReports: false,
		beforeSend: (event) => cleaned(event, page.route.id)
	});
}

/** An error the app caught and shows as its error page, reported all the same. */
export function capture(error: unknown): void {
	Sentry.captureException(error);
}
