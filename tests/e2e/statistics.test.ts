// What an instance tells its admins about the statistics and the updates (sprint
// "Usage statistics"): the notice, the locked setting, the new CE. The dev server
// runs with USAGE_STATISTICS=off (docker-compose.yml, the CI's server) and asks a
// collector at a port nothing listens on; its notice is marked seen by scripts/setup.sh,
// so no other test meets it. The setup's switches are tested with the wizard (auth.test.ts).
//
// These tests change what every admin page shows, so they run alone, after the others
// (playwright.config.ts: the `shared-state` project).
import { expect, test } from '@playwright/test';
import { admin, as, asAdmin, en, logIn, newAccount, sql } from './support';

type Update = { current: string; latest?: string; target?: string };

/**
 * The notice's text on this server: the usage statistics are forced off, so it only
 * sends its update checks (while that switch is on), to the address it is set to.
 */
async function notice(): Promise<string> {
	const { target } = await asAdmin<Update>('GET', '/api/v1/admin/update');
	return en.statistics_notice_updates.replace('{target}', target ?? 'theca.rs');
}

const settings = '/api/v1/admin/settings';

// They share the instance's settings: one after the other.
test.describe.configure({ mode: 'serial' });

test('the notice is for admins, and closed for all of them once one closes it', async ({
	page,
	browser
}) => {
	const text = await notice();
	await asAdmin('PATCH', settings, { statistics_notice_seen: null });
	const pages = [];
	let account: string | undefined;
	try {
		// A member has no administration, so no notice.
		const member = await newAccount('member');
		const memberPage = await browser.newPage();
		pages.push(memberPage);
		await logIn(memberPage, member.email, member.password);
		await memberPage.goto('/admin/accounts');
		await expect(memberPage.getByRole('heading', { name: '404' })).toBeVisible();
		await expect(memberPage.getByText(text)).toHaveCount(0);

		// Two admins: one closes it, the other doesn't see it any more.
		const other = await newAccount('second-admin');
		({ account } = await as<{ account: string }>(other, 'GET', '/api/v1/me'));
		await asAdmin('PATCH', `/api/v1/admin/accounts/${account}`, { instance_admin: true });

		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/accounts');
		await expect(page.getByText(text)).toBeVisible();
		await expect(page.getByRole('link', { name: en.statistics_notice_privacy })).toHaveAttribute(
			'href',
			'https://theca.rs/privacy'
		);
		await page.getByRole('link', { name: en.statistics_notice_settings }).click();
		await expect(page).toHaveURL(/\/admin\/settings$/);
		await expect(page.getByText(text)).toBeVisible();

		await page.getByRole('button', { name: en.close }).click();
		await expect(page.getByText(text)).toHaveCount(0);
		await page.reload();
		await expect(page.getByRole('navigation', { name: en.admin })).toBeVisible();
		await expect(page.getByText(text)).toHaveCount(0);

		const otherPage = await browser.newPage();
		pages.push(otherPage);
		await logIn(otherPage, other.email, other.password);
		await otherPage.goto('/admin/accounts');
		await expect(otherPage.getByRole('navigation', { name: en.admin })).toBeVisible();
		await expect(otherPage.getByText(text)).toHaveCount(0);
	} finally {
		// Seen, as scripts/setup.sh leaves it for the other tests; the second admin demoted.
		await asAdmin('PATCH', settings, { statistics_notice_seen: 'true' });
		if (account) {
			await asAdmin('PATCH', `/api/v1/admin/accounts/${account}`, { instance_admin: false });
		}
		await Promise.all(pages.map((p) => p.close()));
	}
});

test('the notice says what the instance sends, and nothing when it sends nothing', async ({
	page
}) => {
	const text = await notice();
	try {
		await asAdmin('PATCH', settings, { statistics_notice_seen: null });
		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/accounts');
		await expect(page.getByText(text)).toBeVisible();

		// The admin turns the update check off in the settings: the notice follows at once,
		// with nothing left to say.
		await page.getByRole('link', { name: en.statistics_notice_settings }).click();
		await page.getByRole('button', { name: `${en.edit}: ${en.settings_general}` }).click();
		const dialog = page.getByRole('dialog');
		await dialog.getByLabel(en.setting_name_update_check).selectOption({ label: en.off });
		await dialog.getByRole('button', { name: en.save }).click();
		await expect(dialog).toBeHidden();
		await expect(page.getByText(text)).toHaveCount(0);
		await expect(page.getByText(en.statistics_notice_both.split('{')[0])).toHaveCount(0);
		await expect(page.getByRole('button', { name: en.close })).toHaveCount(0);
	} finally {
		await asAdmin('PATCH', settings, { update_check: null, statistics_notice_seen: 'true' });
	}
});

test("the error reports' notice is of its own: an admin who closed the statistics' is told of them", async ({
	page
}) => {
	try {
		// The statistics' notice is seen (scripts/setup.sh), the error reports' is not yet.
		await asAdmin('PATCH', settings, { error_reports_notice_seen: null });
		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/accounts');
		await expect(page.getByText(en.error_reports_notice)).toBeVisible();
		// Only that: the statistics' sentence was seen.
		await expect(page.getByText(en.statistics_notice_updates.split('{')[0])).toHaveCount(0);

		await page.getByRole('button', { name: en.close }).click();
		await expect(page.getByText(en.error_reports_notice)).toHaveCount(0);
		await page.reload();
		await expect(page.getByRole('navigation', { name: en.admin })).toBeVisible();
		await expect(page.getByText(en.error_reports_notice)).toHaveCount(0);
		const stored = await asAdmin<{ key: string; value?: string }[]>('GET', settings);
		expect(stored.find((s) => s.key === 'error_reports_notice_seen')?.value).toBe('true');
	} finally {
		await asAdmin('PATCH', settings, { error_reports_notice_seen: 'true' });
	}
});

test('an admin who has seen neither is told of the statistics and the error reports in one notice', async ({
	page
}) => {
	const statistics = await notice();
	try {
		await asAdmin('PATCH', settings, {
			statistics_notice_seen: null,
			error_reports_notice_seen: null
		});
		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/accounts');
		await expect(page.getByText(statistics)).toBeVisible();
		await expect(page.getByText(en.error_reports_notice)).toBeVisible();
		// One notice, one Close, which closes both.
		await expect(page.getByRole('button', { name: en.close })).toHaveCount(1);
		await page.getByRole('button', { name: en.close }).click();
		await expect(page.getByText(statistics)).toHaveCount(0);
		await expect(page.getByText(en.error_reports_notice)).toHaveCount(0);
	} finally {
		await asAdmin('PATCH', settings, {
			statistics_notice_seen: 'true',
			error_reports_notice_seen: 'true'
		});
	}
});

test("the error reports' switch is the admin's: off, the web app is told, and the notice has nothing to say", async ({
	page
}) => {
	try {
		await asAdmin('PATCH', settings, { error_reports_notice_seen: null });
		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/settings');
		// Unseen, with the reports on, the notice speaks: its absence below has something to lose
		await expect(page.getByText(en.error_reports_notice)).toBeVisible();
		await page.getByRole('button', { name: `${en.edit}: ${en.settings_general}` }).click();
		const dialog = page.getByRole('dialog');
		const switchOf = dialog.getByLabel(en.setting_name_error_reports);
		await expect(switchOf).toBeEnabled();
		// At its default, which says it is on
		await expect(switchOf.locator('option:checked')).toHaveText(/On$/);
		expect(
			(await asAdmin<{ error_reports: boolean }>('GET', '/api/v1/instance')).error_reports
		).toBe(true);

		await switchOf.selectOption({ label: en.off });
		await dialog.getByRole('button', { name: en.save }).click();
		await expect(dialog).toBeHidden();
		// What the web app asks before anyone logs in says off, and so does the notice
		expect(
			(await asAdmin<{ error_reports: boolean }>('GET', '/api/v1/instance')).error_reports
		).toBe(false);
		await expect(page.getByText(en.error_reports_notice)).toHaveCount(0);
	} finally {
		await asAdmin('PATCH', settings, { error_reports: null, error_reports_notice_seen: 'true' });
	}
});

test('a switch the server fixes is shown disabled, with its reason', async ({ page }) => {
	await logIn(page, admin.email, admin.password);
	await page.goto('/admin/settings');
	// The notice's "seen" flag is the app's own: it would show as a setting the app doesn't know.
	await expect(
		page.getByRole('button', { name: `${en.edit}: ${en.settings_general}` })
	).toBeVisible();
	await expect(page.getByText(en.settings_other, { exact: true })).toHaveCount(0);
	await page.getByRole('button', { name: `${en.edit}: ${en.settings_general}` }).click();
	const dialog = page.getByRole('dialog');
	const statistics = dialog.getByLabel(en.setting_name_usage_statistics);
	await expect(statistics).toBeDisabled();
	await expect(dialog.getByText('Turned off by USAGE_STATISTICS on the server')).toBeVisible();
	// The other switch is the admin's.
	await expect(dialog.getByLabel(en.setting_name_update_check)).toBeEnabled();
	// And the server refuses it too, whatever the page does.
	const refused = await asAdmin('PATCH', settings, {
		usage_statistics: 'true'
	}).then(
		() => 'accepted',
		(error: Error) => error.message
	);
	expect(refused).toContain('setting_locked');
});

test('the new CE shows when the update check knows a newer one, and not otherwise', async ({
	page,
	browser
}) => {
	const { current } = await asAdmin<Update>('GET', '/api/v1/admin/update');
	// A plain version: otherwise "the same version" below would say nothing whatever is seeded.
	expect(current).toMatch(/^\d+\.\d+\.\d+$/);
	const url = 'https://hub.docker.com/r/thecacloud/ce';
	// What the daily check would have stored: the collector isn't there to say it.
	const seed = (latest: string, link = url) =>
		sql(
			`INSERT INTO update_check (checked_at, latest, url) VALUES (now(), $1, $2)
			 ON CONFLICT ((true)) DO UPDATE
			 SET checked_at = now(), latest = EXCLUDED.latest, url = EXCLUDED.url`,
			[latest, link]
		);
	const newer = en.update_available.replace('{version}', '99.0.0');
	const link = page.getByRole('link', { name: en.update_available_link });
	const pages = [];
	try {
		await seed('99.0.0');
		await logIn(page, admin.email, admin.password);
		await page.goto('/admin/accounts');
		await expect(page.getByText(newer)).toBeVisible();
		await expect(link).toHaveAttribute('href', url);

		// About says it too, for an admin only.
		await page.goto('/about');
		await expect(page.getByText(en.about_latest)).toBeVisible();
		await expect(page.getByText('99.0.0')).toBeVisible();
		const member = await newAccount('about');
		const memberPage = await browser.newPage();
		pages.push(memberPage);
		await logIn(memberPage, member.email, member.password);
		await memberPage.goto('/about');
		await expect(memberPage.getByText(en.about_server)).toBeVisible();
		await expect(memberPage.getByText(en.about_latest)).toHaveCount(0);

		// A link that isn't a web address (it can't get here through the server, which
		// refuses it, but the page doesn't count on that): said, with no link to it.
		await seed('99.0.0', 'javascript:alert(1)');
		await page.goto('/admin/accounts');
		await expect(page.getByText(newer)).toBeVisible();
		await expect(link).toHaveCount(0);

		// With the update check off, what it found last is not news.
		await seed('99.0.0');
		await asAdmin('PATCH', settings, { update_check: 'false' });
		await page.goto('/admin/accounts');
		await expect(page.getByRole('navigation', { name: en.admin })).toBeVisible();
		await expect(page.getByText(newer)).toHaveCount(0);
		await asAdmin('PATCH', settings, { update_check: null });

		// The same version as this server's: nothing to say.
		await seed(current);
		await page.goto('/admin/accounts');
		await expect(page.getByRole('navigation', { name: en.admin })).toBeVisible();
		await expect(page.getByText(newer)).toHaveCount(0);
		await expect(page.getByText(en.update_available.replace('{version}', current))).toHaveCount(0);
	} finally {
		await asAdmin('PATCH', settings, { update_check: null });
		await sql('DELETE FROM update_check');
		await Promise.all(pages.map((p) => p.close()));
	}
});
