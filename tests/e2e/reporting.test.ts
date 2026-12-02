// What the web app does with an error while its instance sends error reports (sprint "Error
// reports"): the SDK is loaded only then, posts to the instance's own tunnel, and what it posts
// names the page's route pattern and nothing of the page. What the instance does with it
// (the switch, the 24 hours, the redaction, its project) is core's, and tested there: a test
// server's error id can't be aged to let anything leave, so this watches the browser.
//
// The switch is the instance's, which every page reads: these run alone, after the others
// (playwright.config.ts: the `shared-state` project).
import { expect, test, type Page } from '@playwright/test';
import { admin, asAdmin, dropLibrary, logIn, newLibrary } from './support';

const tunnel = '/api/v1/error-reports';
const settings = '/api/v1/admin/settings';

// They share the instance's settings: one after the other.
test.describe.configure({ mode: 'serial' });

/**
 * What a page does about reporting: the envelopes it posts to the tunnel, and whether it
 * downloaded the SDK (the one script that holds the placeholder DSN it is started with).
 */
function watch(page: Page) {
	const seen = { posts: [] as string[], sdk: false };
	page.on('request', (request) => {
		if (request.method() === 'POST' && new URL(request.url()).pathname === tunnel) {
			seen.posts.push(request.postData() ?? '');
		}
	});
	page.on('response', async (response) => {
		if (response.request().resourceType() !== 'script') return;
		const text = await response.text().catch(() => '');
		if (text.includes('theca.invalid')) seen.sdk = true;
	});
	return seen;
}

let thrown = 0;
/** An error out of an event handler on the page, as a bug would be: nobody catches it. */
async function throwOnPage(page: Page, message: string) {
	await page.evaluate((text) => {
		setTimeout(() => {
			throw new Error(text);
		}, 0);
	}, `${message} ${thrown++}`);
}

test('an error on a library page is posted to the instance, with its route and nothing of the page', async ({
	page
}) => {
	const library = await newLibrary('reporting');
	try {
		await logIn(page, admin.email, admin.password);
		const seen = watch(page);
		await page.goto(`/${library.organization}/${library.id}`);
		await expect(page.getByText(library.name).first()).toBeVisible();

		// The SDK starts beside the app, so a bug thrown at once is lost: throw (a new error each
		// time, or the SDK would count it once) until the first envelope is posted.
		const marker = `boom-${Date.now()}`;
		await expect
			.poll(
				async () => {
					await throwOnPage(page, marker);
					return seen.posts.length;
				},
				{ timeout: 20_000 }
			)
			.toBeGreaterThan(0);

		expect(seen.sdk).toBe(true);
		const body = seen.posts[0];
		expect(body).toContain(marker);
		// The page, as the route that rendered it
		expect(body).toContain('/[org=uuid]/[lib=uuid]');
		// Not its address (the host this page was served from, whatever it is), the ids in it,
		// who is signed in, nor a path of the API
		const host = new URL(page.url()).host;
		for (const private_ of [
			library.id,
			library.organization,
			library.name,
			host,
			admin.email,
			'/api/v1/'
		]) {
			expect(body, `${private_} left in what the page posts`).not.toContain(private_);
		}
		// Nothing but the error: no breadcrumbs (a fetch's URL would be a path of the API), no
		// session, no client report
		expect(body).not.toContain('"breadcrumbs"');
		expect(body).not.toMatch(/"type":\s*"(session|sessions|client_report|transaction)"/);
		// The app goes on
		await expect(page.getByText(library.name).first()).toBeVisible();
	} finally {
		await dropLibrary(library);
	}
});

test('with the instance’s switch off, the SDK is never downloaded and nothing is posted', async ({
	page
}) => {
	try {
		await asAdmin('PATCH', settings, { error_reports: 'false' });
		await logIn(page, admin.email, admin.password);
		const seen = watch(page);
		await page.goto('/about');
		await expect(page.getByRole('navigation').first()).toBeVisible();
		// The error that posts when the switch is on, and time for it to
		await throwOnPage(page, 'boom while off');
		await page.waitForTimeout(2000);
		expect(seen.sdk).toBe(false);
		expect(seen.posts).toEqual([]);

		// On again, the same page does report: the watcher sees what it should
		await asAdmin('PATCH', settings, { error_reports: null });
		await page.reload();
		await expect(page.getByRole('navigation').first()).toBeVisible();
		await expect
			.poll(
				async () => {
					await throwOnPage(page, 'boom on again');
					return seen.posts.length;
				},
				{ timeout: 20_000 }
			)
			.toBeGreaterThan(0);
		expect(seen.sdk).toBe(true);
	} finally {
		await asAdmin('PATCH', settings, { error_reports: null });
	}
});
