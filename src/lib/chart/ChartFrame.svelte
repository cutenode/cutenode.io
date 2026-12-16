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
		<div class="table-scroll" tabindex="0" role="group" aria-label={table.label}>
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
	/* Like every block, a chart carries its space below. */
	figure {
		margin: 0 0 var(--gap-block);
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

	.table-scroll {
		margin-top: var(--gap-tight);
	}
</style>
