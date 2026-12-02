// What the web app's error reports keep of an event (the SDK is `sentry.ts`, loaded only while
// the instance sends error reports): the route pattern of the page, never its address, no
// request and no one. The instance redacts what is left (paths, emails, links) before it sends
// anything on.
import type { ErrorEvent } from '@sentry/browser';

/**
 * A route as SvelteKit names it, without its groups: `/(app)/[org=uuid]/[lib=uuid]` is
 * `/[org=uuid]/[lib=uuid]`. A pattern says which page it was and nothing of the library.
 */
export function routeName(id: string | null): string | undefined {
	if (id === null) return undefined;
	return id.replace(/\/\([^/)]*\)/g, '') || '/';
}

/**
 * The event as it may leave the page: the route pattern as its transaction, no request, no
 * user, and no `extra` (where the SDK puts a plain object that was thrown: a name in it would
 * pass the instance's redaction, which can't tell a bare name from a word).
 */
export function cleaned(event: ErrorEvent, routeId: string | null): ErrorEvent {
	event.request = undefined;
	event.user = undefined;
	event.extra = undefined;
	event.transaction = routeName(routeId);
	return event;
}
