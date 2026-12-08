import { goto } from '$app/navigation';

/**
 * Follows the address's `#token`: calls `onchange` now, and again whenever a link changes it, with the id it names
 * when that's one of `ids` (and nothing otherwise). Returns the cleanup, for onMount.
 */
export const followHash = (ids: string[], onchange: (id: string | undefined) => void) => {
	const read = () => {
		const id = decodeURIComponent(location.hash.slice(1));

		onchange(ids.includes(id) ? id : undefined);
	};

	read();
	addEventListener('hashchange', read);

	return () => removeEventListener('hashchange', read);
};

/** Puts `#id` in the address without scrolling, moving focus or adding history, so the view can be shared as is. */
export const writeHash = (id: string) => goto(`#${id}`, { shallow: true, replace: true });
