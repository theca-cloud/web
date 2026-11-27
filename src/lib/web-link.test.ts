import { describe, expect, it } from 'vitest';
import { isWebLink } from './web-link';

describe('isWebLink', () => {
	it('accepts http and https addresses', () => {
		expect(isWebLink('https://hub.docker.com/r/thecacloud/ce')).toBe(true);
		expect(isWebLink('http://localhost:8080/x?y=1')).toBe(true);
	});

	it('refuses what would run or leave the web', () => {
		expect(isWebLink('javascript:alert(1)')).toBe(false);
		expect(isWebLink('JaVaScRiPt:alert(1)')).toBe(false);
		expect(isWebLink('data:text/html,<script>alert(1)</script>')).toBe(false);
		expect(isWebLink('ftp://example.org/file')).toBe(false);
		expect(isWebLink('file:///etc/passwd')).toBe(false);
	});

	it('refuses what is not an address', () => {
		expect(isWebLink('')).toBe(false);
		expect(isWebLink('not a url')).toBe(false);
		expect(isWebLink('/relative/path')).toBe(false);
	});
});
