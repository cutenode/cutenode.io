import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { DEFAULT_STATS_API } from './src/lib/stats/api.ts';

// One per project: Vitest writes each project's name into its browser config.
const browser = () => ({
	enabled: true,
	headless: true,
	provider: playwright(),
	instances: [{ browser: 'chromium' as const }]
});

// The one origin the browser may read from besides the site: the stats API, for panels past fresh_until and the index's
// prefetch. Read from the environment, as build:offline sets it: a .env file would reach the client but not this.
const STATS_ORIGIN = new URL(process.env.VITE_STATS_API || DEFAULT_STATS_API).origin;

// An origin in the shape SvelteKit's CSP types take: a host with a dot in it (127.0.0.1 counts), or localhost.
type Origin = `${string}://${string}.${string}` | `${string}://localhost` | `${string}://localhost:${number}`;

const isOrigin = (origin: string): origin is Origin => /^[a-z]+:\/\/([^/]+\.[^/]+|localhost(:\d+)?)$/.test(origin);

if (!isOrigin(STATS_ORIGIN)) throw new Error(`the CSP can't name VITE_STATS_API's origin, ${STATS_ORIGIN}`);

const STORYBOOK = fileURLToPath(new URL('.storybook', import.meta.url));

/**
 * Every story as a test, with axe failing on any violation (.storybook/preview.ts). The same stories run three ways:
 * light at desktop width, dark, and at a phone's width, so each state is checked in each.
 */
const storybookProject = (name: string, initialGlobals: Record<string, unknown> = {}) => ({
	extends: true as const,
	plugins: [storybookTest({ configDir: STORYBOOK, initialGlobals })],
	test: { name, browser: browser() }
});

export default defineConfig({
	// When the site was built, for the footer's "as of". A constant rather than load data, because 404.html renders in
	// the browser and can't fetch a page's server data.
	define: { __BUILT_AT__: JSON.stringify(new Date().toISOString()) },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			// Plain files in build/, which the Caddyfile serves. 404.html is the page it shows for a missing path; it
			// renders the error page in the browser.
			adapter: adapter({ fallback: '404.html' }),
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'connect-src': ['self', STATS_ORIGIN],
					'img-src': ['self', 'data:'],
					'style-src': ['self', 'unsafe-inline'],
					'font-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self']
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		coverage: {
			provider: 'v8',
			include: ['src/**/*.{ts,svelte}', 'scripts/**/*.ts'],
			// The root layout's server file only sets page options, which the build exercises; story-coverage.ts and
			// stats-types.ts only run their tested libraries; types.gen.ts holds types alone.
			exclude: [
				'src/**/*.{test,spec,stories}.*',
				'src/app.d.ts',
				'src/routes/+layout.server.ts',
				'scripts/**/*.test.ts',
				'scripts/story-coverage.ts',
				'scripts/stats-types.ts',
				'src/lib/stats/types.gen.ts'
			],
			thresholds: { lines: 99.85, functions: 99.9, branches: 90.6, statements: 99.65 }
		},
		projects: [
			{
				extends: true,
				test: {
					name: 'client',
					browser: browser(),
					include: ['src/**/*.svelte.{test,spec}.ts'],
					exclude: ['src/lib/server/**']
				}
			},
			{
				extends: true,
				test: {
					name: 'server',
					environment: 'node',
					// Tests use the content files' own numbers and never call GitHub.
					env: { GITHUB_TOKEN: '' },
					include: ['src/**/*.{test,spec}.ts', 'scripts/**/*.test.ts'],
					exclude: ['src/**/*.svelte.{test,spec}.ts']
				}
			},
			storybookProject('storybook'),
			storybookProject('storybook-dark', { scheme: 'dark' }),
			storybookProject('storybook-phone', { viewport: { value: 'mobile1', isRotated: false } })
		]
	}
});
