import { describe, expect, it } from 'vitest';
import type { ErrorEvent } from '@sentry/browser';
import { cleaned, routeName } from './report';

describe('routeName', () => {
	it('keeps the pattern and drops the groups', () => {
		expect(routeName('/(app)/[org=uuid]/[lib=uuid]/[[node=uuid]]')).toBe(
			'/[org=uuid]/[lib=uuid]/[[node=uuid]]'
		);
		expect(routeName('/(app)/admin/settings')).toBe('/admin/settings');
		expect(routeName('/(public)/(auth)/login')).toBe('/login');
	});

	it('names the root route', () => {
		expect(routeName('/')).toBe('/');
		expect(routeName('/(app)')).toBe('/');
	});

	it('says nothing when the page has no route (a 404)', () => {
		expect(routeName(null)).toBeUndefined();
	});
});

describe('cleaned', () => {
	const event = (): ErrorEvent => ({
		type: undefined,
		message: 'boom',
		exception: { values: [{ type: 'Error', value: 'boom' }] },
		request: { url: 'https://cloud.example.org/3f2b8c1e-9a4d-4e0b-8a55-0c1d2e3f4a5b?token=abc' },
		user: { email: 'alice@example.com', ip_address: '{{auto}}' }
	});

	it("drops the page's address and the person, and names the route", () => {
		const out = cleaned(event(), '/(app)/[org=uuid]/[lib=uuid]');
		expect(out.request).toBeUndefined();
		expect(out.user).toBeUndefined();
		expect(out.transaction).toBe('/[org=uuid]/[lib=uuid]');
		expect(JSON.stringify(out)).not.toMatch(/alice|cloud\.example|token=abc|3f2b8c1e/);
	});

	it('drops what a thrown object left in `extra`', () => {
		const thrown = { ...event(), extra: { __serialized__: { library: 'Payroll 2026' } } };
		const out = cleaned(thrown, null);
		expect(out.extra).toBeUndefined();
		expect(JSON.stringify(out)).not.toContain('Payroll');
	});

	it('keeps what failed', () => {
		const out = cleaned(event(), null);
		expect(out.message).toBe('boom');
		expect(out.exception?.values?.[0]?.value).toBe('boom');
		expect(out.transaction).toBeUndefined();
	});
});
