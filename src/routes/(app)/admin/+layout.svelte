<script lang="ts">
	// The admin's sub-pages (wiki: Web app, Pages and behaviour:
	// lists run to hundreds of rows), a
	// row of links under the title, and above them what an admin should know: what the
	// instance sends (until one has seen it) and a new CE (when there is one).
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { api, call } from '#lib/api.js';
	import { explain } from '#lib/errors.js';
	import { noticeText } from '#lib/notice.js';
	import { m } from '#lib/paraglide/messages.js';
	import { isNewer } from '#lib/version.js';
	import { isWebLink } from '#lib/web-link.js';

	let { children, data } = $props();

	const pages = [
		{ href: '/admin/accounts', label: m.admin_accounts() },
		{ href: '/admin/organizations', label: m.admin_organizations() },
		{ href: '/admin/storages', label: m.admin_storages() },
		{ href: '/admin/providers', label: m.admin_providers() },
		{ href: '/admin/settings', label: m.admin_settings() },
		{ href: '/admin/jobs', label: m.admin_jobs() }
	];

	/** Where the instance sends its statistics: the project's, unless the operator set another. */
	const target = $derived(data.update?.target ?? 'theca.rs');
	/**
	 * What the notice says: what the instance sends and no admin has seen yet, none when
	 * there is nothing of it (an admin who closed the statistics' notice before the error
	 * reports existed is told of those alone).
	 */
	const notice = $derived(
		noticeText(
			{
				usage: data.sends.usage && !data.seen.statistics,
				updates: data.sends.updates && !data.seen.statistics,
				errors: data.sends.errors && !data.seen.errors
			},
			target
		)
	);
	/** The newest CE, when it is newer than this instance and the update check is on. */
	const newer = $derived(
		data.sends.updates && data.update?.latest && isNewer(data.update.latest, data.update.current)
			? data.update
			: undefined
	);

	/** Close: the notice is seen for every admin (an instance setting), and stays closed. */
	async function close() {
		const result = await call(
			api.PATCH('/api/v1/admin/settings', {
				body: { statistics_notice_seen: 'true', error_reports_notice_seen: 'true' }
			})
		);
		if (result.ok) {
			await invalidate('app:admin-notice');
		} else {
			toast.error(explain(result.error));
		}
	}
</script>

<div class="grid gap-6 p-6">
	<h1 class="text-lg font-medium">{m.admin()}</h1>
	{#if notice}
		<Alert.Root>
			<Alert.Description class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<span>{notice}</span>
				<a href="/admin/settings" class="underline underline-offset-4">
					{m.statistics_notice_settings()}
				</a>
				<a
					href="https://theca.rs/privacy"
					target="_blank"
					rel="noopener"
					class="underline underline-offset-4"
				>
					{m.statistics_notice_privacy()}
				</a>
				<Button size="sm" variant="outline" onclick={close}>{m.close()}</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}
	{#if newer?.latest}
		<Alert.Root>
			<Alert.Description class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<span>{m.update_available({ version: newer.latest })}</span>
				{#if newer.url && isWebLink(newer.url)}
					<a href={newer.url} target="_blank" rel="noopener" class="underline underline-offset-4">
						{m.update_available_link()}
					</a>
				{/if}
			</Alert.Description>
		</Alert.Root>
	{/if}
	<nav aria-label={m.admin()} class="flex flex-wrap gap-1 border-b">
		{#each pages as p (p.href)}
			<a
				href={p.href}
				aria-current={page.url.pathname === p.href ? 'page' : undefined}
				class="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
			>
				{p.label}
			</a>
		{/each}
	</nav>
	{@render children()}
</div>
