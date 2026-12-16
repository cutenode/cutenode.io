# cutenode.io

the website for [cutenode](https://github.com/cutenode): cute lil' node projects. the index lists them all (active work first, then tangled), and every project has its own landing page. it's a static SvelteKit site, prerendered at build. the only thing it reads in the browser is the stats API, to keep stats panels fresh.

## adding a project

add one file to `src/content/projects/<slug>.md`. the slug is the URL (`/docov/`). everything below `repo` is optional.

```md
---
name: docov
description: JSDoc and TSDoc coverage for JavaScript and TypeScript. # the tagline
status: active # active or archived
forge: github # github or tangled
repo: https://github.com/cutenode/docov
site: https://example.com # its own website; the page then sends people there
package: https://www.npmjs.com/package/@docov/cli # npm, crates.io, GitHub Marketplace
homepage: true # no site of its own: cutenode.io/docov/ is its homepage
docs: https://github.com/cutenode/docov/tree/main/docs
changelog: https://github.com/cutenode/docov/releases
install: # real commands, the first one leads the page
  - label: npm
    command: npm install --save-dev @docov/cli
usage: { language: sh, code: docov --threshold 80 }
features: [Lists every undocumented declaration]
options: [{ name: --threshold, description: Fail under this percentage., default: '0' }] # homepage only
faq: [{ question: Does it need a build?, answer: No. }] # homepage only
compatibility: { node: '>=22', platforms: [macOS, Linux, Windows] } # homepage only
stars: 0 # github: fallback, the build refreshes it
pushed: 2026-11-17 # github: fallback, the build refreshes it
created: 2026-08-03 # tangled: from `tg repo view`
---

what it is and who it's for, in markdown: the page's "about".
```

the schema is `frontmatterSchema` in `src/lib/server/schema.ts`. it's strict, a project with its own site can't be a homepage, and options, faq and compatibility need `homepage: true`. `pnpm test` checks every file against it, and for em dashes and emoji. content is curated from each project's README and package metadata, not fetched at build.

every page also gets a preview image, `og.png` beside it, drawn at build time from its name and tagline (`src/lib/server/og.ts`), and project pages carry schema.org `SoftwareSourceCode` data.

## stars, dates and releases

at build time the site asks GitHub's GraphQL API for every GitHub project's star count, last push and latest release, in one request. it needs `GITHUB_TOKEN` (any token works; a fine-grained one with no permissions can read public repos). without a token, or if the request fails, the build logs why and uses the numbers in the content files. tangled projects show what's in their file.

```sh
GITHUB_TOKEN=$(gh auth token) pnpm build
```

## charts

a project's chart is a folder, `src/lib/charts/<slug>/`. its `data.server.ts` exports a `load()` that reads the chart's data at build time, and its `Chart.svelte` draws that data. when the chart draws one of the stats API's metrics, `data.server.ts` also exports `metric`, its id, and the page leaves that metric's panel out (nodevu's chart stands in for `release-lines`). the project page picks both up by slug, so adding a chart adds a folder and touches nothing else.

the shared pieces live in `src/lib/chart/`: a UTC time scale that places marks in percentages (so a prerendered chart fits any width without script), the year axis, the timeline, a detail panel whose items open from `#id` links even with JavaScript off, and a frame with the one-sentence summary and every value as a table. charts are ink only, and nothing moves on its own.

nodevu's release lines come from `data/support.json` in the installed `@nodevu/static`, so the chart changes when that package is bumped and the site deploys.

## stats

`src/lib/stats/` reads [cutenode/stats](https://github.com/cutenode/stats), the live stats API, at build time. `loadProjectStats(slug)` fetches a project's metrics and each one's envelope. When the API can't be reached, it logs why and returns `unavailable`, so the build carries on. `VITE_STATS_API` points it somewhere other than https://stats.cutenode.io, like a local `wrangler dev`.

each metric names a view (stat, timeseries, table or list), and `StatView`, `TimeseriesView`, `TableView` and `ListView` draw any metric whose data has that view's shape, with loading, empty, unsupported, stale and error states.

each project page has a stats section, a panel per metric, read at build. a metric that wants more than the generic view gets its own panel, `src/lib/stats/metrics/<id>.svelte`, which exports the `version` of the data it draws and reads that data against its schema in `schemas.json`. adding one adds a file. when the API moves a metric to a version its panel doesn't know, the page draws it with the generic view until the panel catches up. backlog, activity and downloads draw a bar a day (`src/lib/chart/DailyBars.svelte`), and waiting pull requests and releases are rows like the rest of the site. a metric the build couldn't read is left out, and with none left the section is too.

in the browser, a panel reads its metric again once the envelope's `fresh_until` has passed, checks it against the same schema as the build, and keeps the prerendered data if the read fails (`src/lib/stats/live.ts`). on the index, a project's row asks for its metric list when it scrolls into view and reads every metric on hover or focus, so its page opens with fresh numbers. rows only do this when the stats API answered at build. the CSP's `connect-src` allows the stats API's origin, read from `VITE_STATS_API` at build. tests and stories never reach the live API: `.env.test` points them at a closed port, and they use fixtures.

the types for each metric's data are generated from the API's JSON Schemas: `schemas.json` is a snapshot of `/v1/schemas`, and `pnpm stats:types` writes `types.gen.ts` from it. `STATS_API=http://localhost:8787 pnpm stats:types` refreshes the snapshot from that API first.

## scripts

| script                        | what it does                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`                    | the site at http://localhost:5173                                              |
| `pnpm check`                  | everything CI should run: format, lint, types, coverage, e2e, Lighthouse       |
| `pnpm run deploy`             | deploys this checkout to Railway (`pnpm deploy` is pnpm's own command)         |
| `pnpm build`                  | the static site in `build/`                                                    |
| `pnpm build:offline`          | the same, with no stats API, as e2e and Lighthouse build it                    |
| `pnpm serve`                  | `build/` at http://localhost:4180, through the Caddyfile, as Railway serves it |
| `pnpm stats:types`            | the stats API's data types from `src/lib/stats/schemas.json` (see stats)       |
| `pnpm storybook`              | components and pages in every state, light and dark                            |
| `pnpm test` / `test:coverage` | unit, component and story tests (Vitest), with coverage thresholds             |
| `pnpm test:e2e`               | Playwright on `pnpm serve`, desktop and phone, axe in both themes              |
| `pnpm test:lighthouse`        | Lighthouse CI on `pnpm serve`; accessibility and best practices must be 100    |

node comes from `.node-version` (use [fnm](https://github.com/Schniz/fnm)). `pnpm serve`, and so the e2e and Lighthouse runs, need Docker. `E2E_BASE_URL=https://cutenode.io pnpm exec playwright test` runs the e2e suite against the live site.

## hosting

the site runs on [Railway](https://railway.com). `build/` is plain files (every page is `<slug>/index.html`, missing paths get `404.html`), and Railway serves them with Caddy:

- `.railway/railway.ts` is the Railway project: one `cutenode.io` service that builds `main` with Railpack once its checks pass, answers on cutenode.io and www.cutenode.io, and has two variables. `RAILPACK_SPA_OUTPUT_DIR=build` tells Railpack to serve `build/` with Caddy (it doesn't recognize SvelteKit on its own), and `GITHUB_TOKEN` is optional and stays on Railway.
- `Caddyfile` is how Caddy serves it: directory indexes with the trailing-slash redirect (`/docov` to `/docov/`), `404.html` for anything missing, `www` redirected to the apex, long caching for hashed assets, security headers, and `/health` for Railway's healthcheck.

set it up once, with the [Railway CLI](https://docs.railway.com/cli) 5.42.1 or newer:

```bash
railway init --name cutenode.io        # or railway link, if the project exists
railway config apply                   # creates the service; railway config plan previews it
railway domain cutenode.io             # Railway configuration can't register a custom domain,
railway domain www.cutenode.io         # so each host is added once by hand
railway config plan                    # should report no changes
railway variables --set GITHUB_TOKEN=… # optional: any token, a fine-grained one with no permissions works
```

if `railway config apply` stops at the custom domains, run the two `railway domain` lines and apply again. after that, every push to `main` deploys. `pnpm run deploy` deploys a local checkout instead.

### dns

cutenode.io's nameservers are Vercel's, so the records go in Vercel's DNS for the domain. `railway domain` prints the exact values, and the service's domain settings show them too:

| name             | type  | value                                                                                                           |
| ---------------- | ----- | --------------------------------------------------------------------------------------------------------------- |
| `@`              | ALIAS | the `….up.railway.app` target Railway gives cutenode.io (an apex can't hold a CNAME; Vercel DNS supports ALIAS) |
| `www`            | CNAME | the `….up.railway.app` target Railway gives www.cutenode.io                                                     |
| as Railway shows | TXT   | the verification value for each domain                                                                          |

Railway won't route or issue a certificate for a domain until its TXT record is in place.
