# Fresh run compared with the rebuilt analysis — Hyperproof Hypersync SDK

**Branch:** `appmap-fresh-run`, started from the project's code (`aedce2f`) · **Date:** 2026-11-21

The rebuilt analysis (`appmap-analysis` branch) found that a vendor which repeats its paging
cursor makes the SDK collect the same rows again, in proofs (#1) and in pickers (#2). It drove
cursor ("next token") paging. This fresh run started over from the project's code and drove the
paging schemes it did not: a next-page URL (`tokenType: 'url'`) and page-number paging
(`pageBased`).

Four tests in `src/hypersync/appmapFreshRun.test.ts` run `RestDataSourceBase` with the real
`ApiClient` against mock vendor services on 127.0.0.1 (hostnames `mock-vendor.test` and
`mock-other-host.test`, answered with 127.0.0.1 by the egress guard's resolver for this file
only). No real vendor, account or Hyperproof service was used. Recorded with AppMap
(appmap-node 2.27.1) inside a Docker container.

**Recording config.** `src`, as in the rebuilt analysis. The paging loop and the paginators'
methods (`pageDataFromUrl`, `getDataFromUrl`, `paginateRequest`, `getNextPage`) are recorded by
default, private or not; no config change was needed. The jest setup commit from the rebuilt
analysis was reused so the tests can run.

## Result

| Test | Result | Relation to the rebuilt findings |
| --- | --- | --- |
| Follows a next-page URL on the same vendor host (control) | ✅ pass | — |
| Page-number paging collects each page once (control) | ✅ pass | — |
| Page-number paging stops when the vendor sends the same page again | ❌ fail | **Same cause as #2**, in page-number paging, and wider: there is no limit |
| Does not send the vendor token to a host named in a next-page URL | ❌ fail | **New** (N1) |

## What the recordings show

| Recording (`fresh-evidence/`) | Recorded |
| --- | --- |
| `page-number_paging_stops…` | 1,000 `getDataFromUrl`, 1,000 `getNextPage`, 1,000 HTTP `GET /users` in one `getData` call; 999 copies of user `Ada` in the result (expected 1) |
| `does_not_send_the_vendor_token…` | two HTTP requests: `GET http://mock-vendor.test:…/users`, then `GET http://mock-other-host.test:…/collect`, both with an `Authorization` header; the other host's log shows `Bearer vendor-token-not-a-real-secret` |

## What is wider than the rebuilt report said

The rebuilt report counted 25 copies because its mock vendor ended the list after 25 pages. The
SDK itself has no limit: the connector-level paging loop (`RestDataSourceBase.ts:573–607`, shared
by every paging scheme) runs until the vendor stops. In this run, a mock that never stopped
reached page 2,795 within jest's 5-second timeout; the committed test ends the list at 1,000 so it
finishes. A vendor that ignores the page number, or repeats a cursor, keeps a picker request
running and growing in memory until something else stops it. The fix in `REPORT.md` (stop when
the cursor or page repeats) should come with a page limit for every scheme.

## New: N1 — A next-page URL decides where the vendor token goes

**File:** [src/hypersync/Paginator.ts:242](../src/hypersync/Paginator.ts#L242) (`case NextTokenType.Url: return page`)
and `ApiClient`'s handling of absolute URLs in `@hyperproof/integration-sdk`

With `tokenType: 'url'`, the next page is whatever URL the vendor's reply names. `getNextPage`
checks only that it parses (`isValidUrl`). `ApiClient` sends an absolute URL as it is, with the
data source's headers, so the vendor token goes to any public host the reply names. The egress
guard still refuses private and internal addresses, so this is not a path into Hyperproof's
network. The risk is narrower: a vendor reply that is wrong or tampered with (a misconfigured
proxy, a field the vendor fills from user data) sends a customer's vendor credential to a third
party. Browsers and most HTTP clients drop the `Authorization` header when a redirect changes
host; this path has no such rule.

**Suggested severity:** low; the maintainers may judge it differently.

**Fix.** Before following a next-page URL, check that its scheme and host match `baseUrl`; refuse
or drop the credential otherwise. The failing test is the regression test.

## Summary

No contradiction with the rebuilt findings. Finding #2 is wider than reported: page-number paging
has the same weakness, and no paging scheme has an upper limit. One new low finding (N1): a
next-page URL on another host receives the vendor token.
