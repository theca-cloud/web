import { describe, expect, it } from 'vitest';
import { isNewer } from './version';

describe('isNewer', () => {
	it('is true for a higher major, minor or patch', () => {
		expect(isNewer('2.0.0', '1.9.9')).toBe(true);
		expect(isNewer('1.10.0', '1.9.0')).toBe(true);
		expect(isNewer('1.7.1', '1.7.0')).toBe(true);
	});

	it('compares numbers, not text', () => {
		expect(isNewer('1.10.0', '1.9.0')).toBe(true);
		expect(isNewer('1.9.0', '1.10.0')).toBe(false);
	});

	it('is false for the same version or an older one', () => {
		expect(isNewer('1.7.0', '1.7.0')).toBe(false);
		expect(isNewer('1.6.9', '1.7.0')).toBe(false);
		expect(isNewer('0.9.0', '1.0.0')).toBe(false);
	});

	it('is false when either side is not MAJOR.MINOR.PATCH', () => {
		expect(isNewer('1.8.0-rc', '1.7.0')).toBe(false);
		expect(isNewer('2.0.0', 'dev')).toBe(false);
		expect(isNewer('', '1.7.0')).toBe(false);
		expect(isNewer('1.8', '1.7.0')).toBe(false);
		expect(isNewer('1.8.0.1', '1.7.0')).toBe(false);
	});
});
