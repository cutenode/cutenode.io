<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A table cell: plain text, or a link (a line's name linking to its detail, say). */
	type Cell = string | { text: string; href: string };

	let {
		caption,
		table,
		children
	}: {
		/** The chart in a sentence, written at build, so it reads the same with or without script. */
		caption: string;
		/** The same data as rows, for screen readers and anyone who'd rather read than look. */
		table: { label: string; columns: string[]; rows: { id: string; cells: Cell[] }[] };
		children: Snippet;
	} = $props();
</script>

<!-- A chart as a figure: what it says in a sentence, the drawing, then every value as a table. -->
<figure>
	<figcaption>{caption}</figcaption>
	{@render children()}
	<details>
		<summary>{table.label}</summary>
		<!-- A wide table scrolls sideways, and a scrolling region has to take focus for keyboard users. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="scroll" tabindex="0" role="group" aria-label={table.label}>
			<table>
				<thead>
					<tr>
						{#each table.columns as column (column)}<th scope="col">{column}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each table.rows as row (row.id)}
						<tr>
							{#each row.cells as cell, index (index)}
								<svelte:element this={index === 0 ? 'th' : 'td'} scope={index === 0 ? 'row' : undefined}>
									{#if typeof cell === 'string'}{cell}{:else}<a href={cell.href}>{cell.text}</a>{/if}
								</svelte:element>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</details>
</figure>

<style>
	figure {
		margin: 0;
	}

	figcaption {
		margin-bottom: var(--gap-block);
	}

	details {
		margin-top: var(--gap-block);
	}

	summary {
		cursor: pointer;
	}

	.scroll {
		overflow-x: auto;
		margin-top: var(--gap-tight);
		scrollbar-color: var(--ink-soft) transparent;
	}

	/* Rows are set apart by space alone, like every list on the site. */
	table {
		border-collapse: collapse;
		font-size: var(--text-small);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	th,
	td {
		padding: var(--space-1) var(--space-5) var(--space-1) 0;
		text-align: left;
		vertical-align: baseline;
	}

	thead th {
		color: var(--ink-soft);
	}
</style>
