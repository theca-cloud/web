/**
 * Whether `text` is an http(s) address: the only kind of link the server's data may
 * lead to (a `javascript:` or `data:` address would run in the admin's session).
 */
export function isWebLink(text: string): boolean {
	return URL.canParse(text) && ['http:', 'https:'].includes(new URL(text).protocol);
}
