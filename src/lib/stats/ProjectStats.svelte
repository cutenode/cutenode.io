<script lang="ts">
	import PageSection from '#lib/components/PageSection.svelte';
	import type { MetricEnvelope, MetricState, ProjectStats } from './client.ts';
	import { freshest } from './live.ts';
	import { panelFor } from './panels.ts';

	let { stats }: { stats: ProjectStats } = $props();

	// A metric the build couldn't read is left out rather than shown as a line saying so, and with none left the section
	// goes too, so an API outage costs a page its stats and nothing else.
	const shown = $derived(stats.status === 'ok' ? stats.metrics.filter(({ state }) => state.status !== 'unavailable') : []);

	// Envelopes newer than the prerendered ones, read in the browser once the build's are past fresh_until. Keyed by
	// href, which names the project, so one project's never shows on another's page.
	let live = $state<Record<string, MetricEnvelope>>({});

	const refresh = async (href: string, state: MetricState) => {
		const envelope = await freshest(href, state);

		if (envelope && envelope !== state) live[href] = envelope;
	};

	// An effect rather than onMount, so a page reached by client-side navigation from another project checks its own.
	$effect(() => {
		for (const { summary, state } of shown) void refresh(summary.href, state);
	});
</script>

<!-- A project's live stats, one panel per metric, each drawn by its own panel or the generic view for its data. -->
{#if shown.length > 0}
	<PageSection id="stats" label="stats">
		{#each shown as { summary, state } (summary.id)}
			{@const Panel = panelFor(summary)}
			<Panel title={summary.title} state={live[summary.href] ?? state} />
		{/each}
	</PageSection>
{/if}
