import { api, call } from '#lib/api.js';

/** The SDK's module, once the instance has said it sends error reports and it is loaded. */
let sdk: typeof import('#lib/sentry.js') | undefined;

/**
 * Starts the web app's error reporting, if its instance sends error reports (the public
 * `GET /api/v1/instance`, which says off for an older server too). Off, or the answer or the
 * module not coming: nothing is loaded or sent, and the app doesn't wait for it.
 */
export async function startReporting(): Promise<void> {
	const instance = await call(api.GET('/api/v1/instance'));
	if (!instance.ok || !instance.data.error_reports) return;
	const loaded = await import('#lib/sentry.js').catch(() => undefined);
	loaded?.start();
	sdk = loaded;
}

/** An error the app shows as its error page: reported while the reporting is on. */
export function report(error: unknown): void {
	sdk?.capture(error);
}
