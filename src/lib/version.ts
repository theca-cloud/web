/** The numbers of a `MAJOR.MINOR.PATCH` version, or `null` for any other text. */
function numbers(version: string): number[] | null {
	const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
	return match ? match.slice(1).map(Number) : null;
}

/**
 * Whether `latest` is a newer version than `current`: false when they are equal, or
 * when either isn't a plain `MAJOR.MINOR.PATCH` (a build of the project, say).
 */
export function isNewer(latest: string, current: string): boolean {
	const a = numbers(latest);
	const b = numbers(current);
	if (!a || !b) return false;
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) return a[i] > b[i];
	}
	return false;
}
