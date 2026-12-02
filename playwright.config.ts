import { defineConfig, devices } from '@playwright/test';

// scripts/dev.sh's ports, unless the environment sets them (CI). The test
// workers inherit them (support.ts).
try {
	process.loadEnvFile();
} catch {
	// No .env: the defaults.
}
const local = `http://localhost:${process.env.APP_PORT ?? 5193}`;

// THECA_TEST_APP (CI): the server serving build/, as in production. Unset: the
// Vite dev server, started here, in front of scripts/dev.sh's server.
const app = process.env.THECA_TEST_APP;
// The second server, never set up, serving build/ (the setup wizard's tests).
const fresh = process.env.THECA_TEST_FRESH ?? 'http://localhost:8094';

const browser = {
	...devices['Desktop Chrome'],
	// Full Chromium: the headless shell ignores the flag below.
	channel: 'chromium' as const,
	// CI serves the app over plain HTTP on a host name (http://theca:8080):
	// not a secure context, so no Service Worker without this flag.
	launchOptions: app
		? { args: [`--unsafely-treat-insecure-origin-as-secure=${app},${fresh}`] }
		: undefined
};

// The tests that change what every admin page shows (the statistics notice, the error reports, the new
// CE's line) run alone, after the others: a page of another file would meet them. Each file
// is a project of its own, one after the other: two of them in parallel would turn the same
// instance setting under each other.
const sharedState = /statistics\.test\.ts$/;
const reporting = /reporting\.test\.ts$/;

export default defineConfig({
	testDir: 'tests/e2e',
	use: { baseURL: app ?? local },
	projects: [
		{ name: 'chromium', use: browser, testIgnore: [sharedState, reporting] },
		{ name: 'shared-state', use: browser, testMatch: sharedState, dependencies: ['chromium'] },
		{ name: 'reporting', use: browser, testMatch: reporting, dependencies: ['shared-state'] }
	],
	webServer: app ? undefined : { command: 'npm run dev', url: local, reuseExistingServer: true }
});
