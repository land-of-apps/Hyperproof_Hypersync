# Fixes for the AppMap findings — Hyperproof Hypersync SDK

**Branch:** `appmap-fix` (built on `appmap-analysis` and `appmap-fresh-run`) · **Date:** 2026-11-21

Each finding in `REPORT.md` and `FRESH-RUN.md` has a fix on this branch. The finding's failing test
now passes, and the AppMap recording of that test was made again to show the new flow. To accept
a fix, merge the commit that makes it (or the whole branch); to decline one, leave it out.

Tests: `npx jest` — 260 pass. `ProofProviderFactory.test.ts` still cannot load its fixtures (see
`REPORT.md`). The scenario tests use mock vendor services on 127.0.0.1; no vendor, account or
Hyperproof service is used.

**Correction to REPORT.md.** The report counts 25 copies because its mock vendor ended the list
after 25 pages. Before this fix the SDK had no page limit; see `FRESH-RUN.md`.

| # | Finding | Fix | Where | Test that now passes |
| --- | --- | --- | --- | --- |
| 1 | A vendor that repeats its cursor puts one user into a proof many times | Job-level paging raises an error when the next cursor equals the one requested | `src/hypersync/RestDataSourceBase.ts` | `lists each user once in a proof when the vendor repeats its cursor` |
| 2 | The same repeat fills a picker; page-number paging too; no limit (fresh run) | The connector-level loop stops when a cursor repeats or a whole page of rows repeats, and after `MAX_CONNECTOR_PAGES` (10,000); rows so far are returned and a warning is logged | `src/hypersync/RestDataSourceBase.ts` | the two picker tests, `page-number paging stops when the vendor sends the same page again` |
| N1 | A next-page URL on another host receives the vendor token (fresh run) | `tokenType: 'url'` refuses a next-page URL whose origin differs from `baseUrl` | `src/hypersync/Paginator.ts` | `does not send the vendor token to a host named in a next-page URL` |

## Risk analysis

| Fix | What could go wrong | How likely | Mitigation |
| --- | --- | --- | --- |
| 1 | A vendor whose cursor legitimately stays the same between pages (none known) would stop syncing | Low | The error names the data set and the cursor |
| 2 | Two consecutive pages with identical rows end paging early; a data set above 10,000 pages is cut off | Very low / low | The warning in the log says why paging stopped; raise `MAX_CONNECTOR_PAGES` if needed |
| N1 | A vendor whose next-page links point to a different host (for example a CDN or regional API) stops paging | Low to medium for some vendors | Make the allowed hosts configurable per data source if such a vendor exists |

## Before and after, as AppMap recorded it

Each fix's before graph, code change and after graph are side by side in
[`before-after/BEFORE-AFTER.md`](before-after/BEFORE-AFTER.md).
