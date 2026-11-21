# AppMap Runtime Analysis — Hyperproof Hypersync SDK

**Scope:** `src/hypersync` at `aedce2f` (Update hypersync-sdk to 7.0.1) · **Date:** 2026-11-21 ·
**Branch:** `appmap-analysis` (test runner, recording config, scenario tests, this report)

**Method:** runtime analysis. The existing suite and seven scenario tests in
`src/hypersync/appmapScenarios.test.ts` (256 tests) were recorded with AppMap (appmap-node 2.27.1,
CLI 3.206.0; 243 recordings), run inside a Docker container.

> ⚠️ **How this analysis works.** AppMap records every function call, argument, return value and
> HTTP request while tests run. The existing tests replace the vendor with mocked `ApiClient`
> methods, so the paging loops never meet a real HTTP reply. Seven scenario tests were written for
> this analysis: they run `RestDataSourceBase` with the real `ApiClient` against a mock vendor, an
> HTTP server on 127.0.0.1 that pages a user list and can repeat its cursor, rate-limit, reject the
> token or answer with HTML. No real vendor, account or Hyperproof service was used. Every test
> asserts what a caller should see, so a failing test is a finding. Produced with the beta
> `appmap-analyze` skill.

## What the code does

A Hypersync pulls data from another service (an identity provider, a cloud console, a ticketing
system) into Hyperproof. It feeds two things: **proofs**, the dated evidence an auditor reviews,
and **pickers**, the lists a user chooses from when setting up a Hypersync. Vendors return long
lists one page at a time; each page carries a cursor that says "ask for this next", and no cursor
means the list is done.

## Summary

| Severity | Findings | Action required |
| --- | --- | --- |
| 🔴 High | 0 | — |
| 🟡 Medium | 2 (#1, #2) | Stop paging when the cursor repeats, in both the proof and the picker paths |
| 🟢 Low | 0 | — |

253 of 256 tests pass. The three that fail point to the two findings, which share one cause: the
paging code never compares a new cursor with the one it just used.

## Findings

### 1 · 🟡 MEDIUM — A vendor that repeats its cursor puts one user into a proof 25 times

**File:** [src/hypersync/JsonProofProvider.ts:376](../src/hypersync/JsonProofProvider.ts#L376) ·
**Evidence:** failing test `lists each user once in a proof when the vendor repeats its cursor`;
count and recorded values
([evidence](evidence/lists_each_user_once_in_a_proof_when_the_vendor_repeats_its_cursor.appmap.json))

**Background.** For proofs, the SDK fetches one page per sync step and hands the page's cursor
back as `nextPage`; the Hyperproof sync service then calls again with it. That service is not in
this repository, so the test stands in for it with a loop that calls `getData` again with each
`nextPage`, the way a sync does. The mock vendor answers `page2` with the same user and the same
cursor until it has served 25 pages.

```
getData(page=undefined) → GET /users              → [Ada]  next: page2
getData(page='page2')   → GET /users?cursor=page2 → [Ada]  next: page2   ┐
getData(page='page2')   → GET /users?cursor=page2 → [Ada]  next: page2   │ 24 times
…                                                                         ┘
proof: Ada, Ada, Ada, … 25 rows for one user                             (recorded)
```

```
$ appmap query find calls --method paginateRequest --appmap lists_each_user_once_in_a_proof_when_the_vendor_repeats_its_cursor --limit 0
APPMAP                                                                                                          FQID                                 LOCATION                       ELAPSED  PARAMS                                                                                                             RETURN
Hypersync data source against a fake vendor lists each user once in a proof when the vendor repeats its cursor  hypersync/Paginator#paginateRequest  src/hypersync/Paginator.ts:66  0ms      relativeUrl='users', baseUrl='http://fake-vendor.test:41381', messageBody=undefined, method='GET', page=undefined  { pagedRelativeUrl: 'users', pagedMessageBody: undefined }
Hypersync data source against a fake vendor lists each user once in a proof when the vendor repeats its cursor  hypersync/Paginator#paginateRequest  src/hypersync/Paginator.ts:66  0ms      relativeUrl='users', baseUrl='http://fake-vendor.test:41381', messageBody=undefined, method='GET', page='page2'    { pagedRelativeUrl: 'users?cursor=page2', pagedMessageBody: undefined }
…
```

| In this recording | Count |
| --- | --- |
| `RestDataSourceBase#getData` calls | 25 (1 first page, 24 with `page='page2'`) |
| `Paginator#paginateRequest` with `page='page2'` | 24 |
| HTTP `GET /users` to the vendor | 25 |
| Rows for user `Ada` in the result | 25 (expected 1) |

**What is right.** Paging stops correctly when the vendor ends the list, and every page's reply is
checked before it is used.

**What is off.** Audit evidence built from such a vendor lists the same person many times. An
auditor counting users, or matching them against another system, gets the wrong answer, and
nothing marks the proof as suspect. A vendor that never stops repeating keeps the sync going until
something outside the SDK stops it.

**Fix.** In `getData`, when the next cursor equals the page just requested (or one already seen in
this sync, carried in the sync metadata), stop and report a paging error instead of returning it
as `nextPage`. The regression test is the one above.

### 2 · 🟡 MEDIUM — The same repeat fills a picker with 25 copies of one name

**File:** [src/hypersync/RestDataSourceBase.ts:607](../src/hypersync/RestDataSourceBase.ts#L607) ·
**Evidence:** failing tests `lists each user once in the picker when the vendor repeats its cursor`
and `stops paging the picker when the cursor stops changing`; count and recorded values
([evidence](evidence/lists_each_user_once_in_the_picker_when_the_vendor_repeats_its_cursor.appmap.json))

**Background.** For pickers and other data fetched in one go, `RestDataSourceBase` pages inside a
single `getData` call (connector-level paging): it requests a page, appends its rows, and repeats
`while (connectorPage !== undefined)`. The picker code in `JsonCriteriaProvider`
([line 321](../src/hypersync/JsonCriteriaProvider.ts#L321)) has its own `while (nextPage)` loop of
the same shape.

```
$ appmap query find calls --method paginateRequest --appmap lists_each_user_once_in_the_picker_when_the_vendor_repeats_its_cursor --limit 0
APPMAP                                                                                                             FQID                                 LOCATION                       ELAPSED  PARAMS                                                                                                             RETURN
Hypersync data source against a fake vendor lists each user once in the picker when the vendor repeats its cursor  hypersync/Paginator#paginateRequest  src/hypersync/Paginator.ts:66  0ms      relativeUrl='users', baseUrl='http://fake-vendor.test:46359', messageBody=undefined, method='GET', page=undefined  { pagedRelativeUrl: 'users', pagedMessageBody: undefined }
Hypersync data source against a fake vendor lists each user once in the picker when the vendor repeats its cursor  hypersync/Paginator#paginateRequest  src/hypersync/Paginator.ts:66  0ms      relativeUrl='users', baseUrl='http://fake-vendor.test:46359', messageBody=undefined, method='GET', page='page2'    { pagedRelativeUrl: 'users?cursor=page2', pagedMessageBody: undefined }
…
```

| In this recording | Count |
| --- | --- |
| `RestDataSourceBase#getData` calls | 1 |
| `Paginator#paginateRequest` with `page='page2'` | 24 |
| HTTP `GET /users` to the vendor | 25 |
| Entries in the returned list | 25 copies of `Ada` (expected 1) |

**What is off.** The person setting up the Hypersync sees one name 25 times in the list. With a
vendor that repeats indefinitely, the picker's request never finishes.

**Fix.** Keep the set of cursors already requested in the connector-level loop (and in
`JsonCriteriaProvider`'s loop) and stop with an error when one comes back. The regression tests
are the two above.

## Checks performed

| Check | Result | Note |
| --- | --- | --- |
| Paging when the vendor repeats its cursor | 🟡 → #1, #2 | proof and picker paths |
| Paging when the vendor ends the list normally | ✅ | `collects every page once…` |
| Rate limits | ✅ | a 429 is reported as an error with status 429, not as partial data |
| Rejected token | ✅ | reported, and the token does not appear in the error |
| Replies that are not data | ✅ | an HTML reply raises "Failed to convert response body to JSON" |
| Egress guard on vendor hosts | ✅ | IP-literal and private hosts are refused; see "About the tooling" |
| Existing suite | ✅ 249 pass | one suite cannot load its fixtures (below) |
| Recorder side effects | ✅ none | the same three tests fail with and without the recorder |
| Noise check | ✅ | all recorded calls are the SDK's own code |

## What the recordings showed

| # | Evidence | Found by the recording, or confirmed by it |
| --- | --- | --- |
| 1 | count, recorded values, failing test | found: 24 requests for the same cursor and 25 rows for one user |
| 2 | count, recorded values, failing tests | found: 24 requests for the same cursor inside one `getData` call |

Both rest on recorded counts and failing tests, and both were found by the recordings.

<details>
<summary><b>Analysis detail</b> — setup, tests, existing problems, tooling</summary>

### Test runner

The repository has `*.test.ts` files but no test runner in `package.json`. This branch adds
`jest`, `ts-jest` and `@types/jest` as dev dependencies and a `jest.config.js` that maps the
package's own name and two `…/src` import paths so the existing tests load.

### Tests written for this analysis

`src/hypersync/appmapScenarios.test.ts`: 4 pass (normal paging, rate limit, rejected token, HTML
reply) and 3 fail (the findings). The mock vendor is in the same file.

### Existing problems

`ProofProviderFactory.test.ts` cannot run: it loads fixtures from `../../../merge/src`, a path
outside this repository (`Cannot find module '/merge/src/json/messages.json'`). See
`plain-run.txt`.

### About the tooling

The SDK's egress guard (`@hyperproof/integration-sdk` `util/ssrfGuard`) refuses IP-literal hosts,
resolves every other host over DNS-over-HTTPS with public resolvers, and refuses private or
reserved addresses, so a mock vendor on 127.0.0.1 cannot be reached as-is. For the scenario test
file only, the guard's `resolveSafeAddresses` answers the mock vendor's hostname
(`fake-vendor.test`) with `127.0.0.1`; every other hostname still goes through the real resolver,
and the scheme check, IP-literal check and address pinning run unchanged. The paging loops `await`
each request, so recordings show each page as its own top-level step; counts come from
`appmap query find calls`.

</details>

## How this analysis was invoked

- **Request:** rebuild the AppMap analysis of Hyperproof's Hypersync SDK for the Forgepoint review.
- **Run:** `npx appmap-node npx jest` in `node:22-slim` with the project mounted at `/src`.
- **Plain run:** `npx jest`, output in [plain-run.txt](plain-run.txt).
