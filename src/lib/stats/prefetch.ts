import type { Attachment } from 'svelte/attachments';
import { prefetch } from './live.ts';

/**
 * For a project's row on the index: once the row scrolls into view, ask the stats API for the project's metric list
 * (which warms the API's caches), and on hover or focus read every metric, so the project page opens with fresh stats.
 */
export const prefetchOnApproach =
	(slug: string): Attachment<HTMLElement> =>
	(row) => {
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry.isIntersecting) return;

			observer.disconnect();
			void prefetch(slug);
		});
		const approach = () => void prefetch(slug, { full: true });

		observer.observe(row);
		row.addEventListener('pointerenter', approach, { once: true });
		row.addEventListener('focusin', approach, { once: true });

		return () => {
			observer.disconnect();
			row.removeEventListener('pointerenter', approach);
			row.removeEventListener('focusin', approach);
		};
	};
