import type { ClientInit, HandleClientError } from '@sveltejs/kit/hooks';
import { m } from '#lib/paraglide/messages.js';
import { report, startReporting } from '#lib/reporting.js';

// The error reporting starts beside the app, never in front of it: what is thrown before it is
// up is lost.
export const init: ClientInit = () => {
	void startReporting();
};

// What reaches the error page (a throw in `load` or a render, a `Panic`): the
// details go to the console, the user gets a generic message, and the instance, if it sends
// error reports, gets the error.
export const handleError: HandleClientError = ({ error }) => {
	console.error(error);
	report(error);
	return { message: m.error_unexpected() };
};
