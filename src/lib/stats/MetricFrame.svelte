<script lang="ts" generics="Model">
	import type { Snippet } from 'svelte';
	import { day } from '#lib/format.ts';
	import type { MetricEnvelope, MetricState } from './client.ts';
	import { isHttpUrl } from './shape.ts';

	let {
		title,
		state,
		model,
		isEmpty,
		children
	}: {
		title: string;
		state: MetricState;
		/** The view's reading of the data: null when the data doesn't have the view's shape. */
		model: (data: unknown) => Model | null;
		isEmpty: (model: Model) => boolean;
		children: Snippet<[Model]>;
	} = $props();

	const id = $props.id();

	// What each forges operation reads, in a visitor's words.
	const READS: Record<string, string> = {
		'repos.get': 'repository details',
		'threads.list': 'issues and pull requests',
		'threads.reviews': 'reviews',
		'threads.comments': 'comments',
		'releases.list': 'releases',
		'contents.tags': 'tags',
		'contents.getFile': 'files'
	};

	const unsupported = (reason: NonNullable<MetricEnvelope['unsupported']>) => {
		const reads = READS[reason.capability] ?? reason.capability.replaceAll('.', ' ');

		return reason.level === 'not_applicable' ? `this forge has no ${reads}.` : `${reads} can't be read here yet.`;
	};

	const envelope = $derived('schema' in state ? state : undefined);
	const read = $derived(envelope?.data == null ? undefined : model(envelope.data));
</script>

<!-- One metric: its title, then its data, or one line saying why there isn't any. Its sources close it. -->
<section class="metric" aria-labelledby="{id}-title" aria-busy={state.status === 'loading'}>
	<h3 id="{id}-title">{title}</h3>

	{#if state.status === 'loading'}
		<p class="muted">loading</p>
	{:else if state.status === 'unavailable'}
		<p class="muted">not available right now.</p>
	{:else if envelope?.unsupported}
		<p class="muted">{unsupported(envelope.unsupported)}</p>
	{:else if read === undefined || read === null}
		<p class="muted">couldn't load this right now.</p>
	{:else if isEmpty(read)}
		<p class="muted">nothing here yet.</p>
	{:else}
		{@render children(read)}
		{#if state.status === 'stale' && envelope?.fetched_at}
			<p class="muted">as of {day(envelope.fetched_at)}, so it may be out of date.</p>
		{/if}
	{/if}

	{#each envelope?.notes ?? [] as note (note)}
		<p class="muted">{note}</p>
	{/each}

	{#if envelope && envelope.sources.length > 0}
		<p class="muted">
			from {#each envelope.sources as source, index (source.url)}{index > 0 ? ', ' : ''}{#if isHttpUrl(source.url)}<a
						href={source.url}>{source.label}</a
					>{:else}{source.label}{/if}{/each}
		</p>
	{/if}
</section>

<style>
	/* Metrics stack a section gap apart, so each reads as its own group. Like every block, each carries its space below. */
	.metric:not(:last-child) {
		margin-bottom: var(--gap-section);
	}

	/* A step under a section's h2, by size alone like every heading. */
	h3 {
		margin: 0 0 var(--gap-tight);
		font-size: var(--text-lead);
		font-weight: normal;
		line-height: 1.2;
	}
</style>
