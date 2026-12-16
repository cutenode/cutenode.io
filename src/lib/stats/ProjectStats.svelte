<script lang="ts">
	import PageSection from '#lib/components/PageSection.svelte';
	import type { ProjectStats } from './client.ts';
	import { panelFor } from './panels.ts';

	let { stats }: { stats: ProjectStats } = $props();

	// A metric the build couldn't read is left out rather than shown as a line saying so, and with none left the section
	// goes too, so an API outage costs a page its stats and nothing else.
	const shown = $derived(stats.status === 'ok' ? stats.metrics.filter(({ state }) => state.status !== 'unavailable') : []);
</script>

<!-- A project's live stats, one panel per metric, each drawn by its own panel or the generic view for its data. -->
{#if shown.length > 0}
	<PageSection id="stats" label="stats">
		{#each shown as { summary, state } (summary.id)}
			{@const Panel = panelFor(summary)}
			<Panel title={summary.title} {state} />
		{/each}
	</PageSection>
{/if}
