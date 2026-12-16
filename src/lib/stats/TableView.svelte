<script lang="ts">
	import type { MetricState } from './client.ts';
	import MetricFrame from './MetricFrame.svelte';
	import { tableModel } from './shape.ts';

	let { title, state }: { title: string; state: MetricState } = $props();
</script>

<!-- Rows of values under named columns, the first naming its row. -->
<MetricFrame {title} {state} model={tableModel} isEmpty={(table) => table.rows.length === 0}>
	{#snippet children(table)}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" tabindex="0" role="group" aria-label={title}>
			<table>
				<thead>
					<tr>
						{#each table.columns as column (column)}<th scope="col">{column}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each table.rows as row, index (index)}
						<tr>
							{#each row as cell, column (column)}
								<svelte:element this={column === 0 ? 'th' : 'td'} scope={column === 0 ? 'row' : undefined}>
									{cell}
								</svelte:element>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/snippet}
</MetricFrame>

<style>
	.table-scroll {
		margin-bottom: var(--gap-block);
	}
</style>
