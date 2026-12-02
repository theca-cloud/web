import { error } from '@sveltejs/kit';
import { api, call } from '#lib/api.js';
import { m } from '#lib/paraglide/messages.js';

/**
 * The instance admin's pages: anyone else gets the 404 page. What the admin should know
 * is loaded here for every page under it: what the instance sends (the notice, until one
 * admin closes it) and the new version, when there is one. They have a dependency of
 * their own, `app:admin-notice`, which the notice's Close and the settings page's Save
 * invalidate (a page that refreshes its list often, the jobs', doesn't reload them).
 * An answer that can't be read shows nothing: the pages work without it.
 */
export async function load({ parent, fetch, depends }) {
	depends('app:admin-notice');
	const { me } = await parent();
	if (!me.instance_admin) {
		error(404, m.error_not_found());
	}
	const [update, settings] = await Promise.all([
		call(api.GET('/api/v1/admin/update', { fetch })),
		call(api.GET('/api/v1/admin/settings', { fetch }))
	]);
	const list = settings.ok ? settings.data : [];
	/** A setting as it is in force: its stored value, else its default; off when the server fixes it. */
	const on = (key: string) => {
		const setting = list.find((s) => s.key === key);
		return (
			setting !== undefined && !setting.locked && (setting.value ?? setting.default) === 'true'
		);
	};
	return {
		/** What the daily update check learned, with the collector's address if it isn't ours. */
		update: update.ok ? update.data : undefined,
		/** What the instance sends. */
		sends: {
			usage: on('usage_statistics'),
			updates: on('update_check'),
			errors: on('error_reports')
		},
		/**
		 * Whether an admin has seen each part of the notice; true when it can't be told: no
		 * nagging.
		 */
		seen: {
			statistics: settings.ok ? on('statistics_notice_seen') : true,
			errors: settings.ok ? on('error_reports_notice_seen') : true
		}
	};
}
