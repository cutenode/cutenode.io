<script lang="ts">
	import { stars, year } from '#lib/format.ts';
	import { registryName, type Project } from '#lib/project.ts';
	import { prefetchOnApproach } from '#lib/stats/prefetch.ts';
	import ProjectName from './ProjectName.svelte';

	let {
		project,
		prefetchStats = false
	}: {
		project: Project;
		/** Whether to read the project's stats ahead of a visit: only when the build found the stats API. */
		prefetchStats?: boolean;
	} = $props();

	const when = $derived(project.pushed ?? project.created);
	// Where you'd get it: its registry when it's published, otherwise the forge it lives on.
	const kind = $derived(project.package ? registryName(project.package) : project.forge);
	const starCount = $derived(project.forge === 'github' && project.stars ? stars(project.stars) : undefined);
</script>

<!-- One project in the index (a .rows list): the name and its details on the first line, what it is under them. Its
     stats are read ahead, when there's an API to read, as it comes into view and as the pointer or focus reaches it. -->
<li {@attach prefetchStats && prefetchOnApproach(project.slug)}>
	<span class="line">
		<a href="/{project.slug}/"><ProjectName name={project.name} /></a>
		<span class="details">
			<span>{kind}</span>
			{#if starCount}<span>{starCount}</span>{/if}
			{#if when}<span>{year(when)}</span>{/if}
		</span>
	</span>
	<span class="description">{project.description}</span>
</li>

<style>
	/* What it is, in the secondary grey, so the name stays the row's lead. */
	.description {
		display: block;
		color: var(--ink-soft);
	}
</style>
