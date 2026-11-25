# Confidential report: Hyperproof Hypersync SDK (one security issue, one evidence-integrity issue)

**To:** Hyperproof security team (contact to be confirmed; see note)
**From:** Elizabeth Lawler, Founder, AppMap (AppLand Inc.)
**Date:** DRAFT, 25 November 2026
**Status:** Private. Not published.

> **Note on channel.** Hyperproof's published vulnerability disclosure program covers hyperproof.app, hyperproofgov.app and hyperproof.eu. It does not mention the open-source SDK and gives no email address. We'd like to ask the right contact first, rather than send this through a channel that isn't meant for it.

## What we are asking

We found one low-severity security issue and one data-integrity issue in your public Hypersync SDK (`Hyperproof/hypersync-sdk`, `src/hypersync`). The integrity issue matters because it affects the evidence that auditors review. We are reporting both privately so you can fix them first. Each comes with a proposed fix and the tests that prove it.

## What we tested, and how

- **Version:** `aedce2f` ("Update hypersync-sdk to 7.0.1", 14 Aug 2026). On 25 November 2026 this was still the latest public commit.
- We ran the public code on our own computers only, against a **mock** vendor API with made-up tokens. No Hyperproof account, service or customer data was used. The Hyperproof sync service isn't in this repository, so the tests stand in for it with a loop that calls `getData` with each `nextPage`, the way a sync does.
- AppMap recorded each test run: every function call with its arguments and return values. Each finding rests on **a test that fails on the current code and passes with the fix**, plus the **recording**. We re-ran all the tests on 25 November 2026, and every finding still reproduces.

## Summary

Severities are our suggestion; please judge them yourselves.

| # | Suggested severity | Type | What could happen |
| --- | --- | --- | --- |
| N1 | Low | **Security** | A next-page URL in a vendor's reply decides where the customer's vendor token is sent, including to another public host |
| 1–2 | Medium | Evidence integrity | A vendor that repeats its paging cursor or page fills a proof, or a picker, with copies of the same row, **with no limit** |

## The security finding

### N1 · Low · The vendor token follows a next-page URL to any public host

**Where:** `src/hypersync/Paginator.ts` line 242 (`case NextTokenType.Url: return page`), together with how `ApiClient` in `@hyperproof/integration-sdk` handles absolute URLs

**What an attacker would get.** A customer's credential for one of their vendors, such as a SaaS admin token used to collect evidence. They would need to control what a vendor's reply says the next page is. That could be a misconfigured proxy, a tampered reply, or a field the vendor fills from user data.

**What is already right.** The egress guard still refuses private and internal addresses, so this is **not** a path into Hyperproof's network. That's why we suggest low severity.

**What happens.** With `tokenType: 'url'`, the next page is whatever URL the reply names. `getNextPage` checks only that the URL parses (`isValidUrl`). `ApiClient` sends an absolute URL as it is, with the data source's headers. The recording shows the second request going to a different host with the vendor token attached. Browsers and most HTTP clients drop the login header when a redirect changes host. This path has no such rule.

**How to reproduce.** Test `does not send the vendor token to a host named in a next-page URL`.

**Why a static scan missed it.** Semgrep (`p/typescript`, `p/javascript`, `p/nodejs`, `p/security-audit`, `p/secrets`) reported nothing in this project. The URL comes from the vendor's own reply, which scanners treat as trusted, and the headers are added in a different package (`integration-sdk`). The leak only shows when a reply names another host and you watch where the request actually goes.

**Suggested fix.** With `tokenType: 'url'`, refuse a next-page URL whose scheme and host differ from `baseUrl`.

**Risk of the fix.** Low to medium for some vendors. A vendor whose next-page links legitimately point to a different host, such as a CDN or a regional API, would stop paging. If such a vendor exists, make the allowed hosts configurable per data source.

## The evidence-integrity findings

### 1–2 · Medium · A repeating vendor fills proofs and pickers with duplicates, without limit

**Where:** `src/hypersync/RestDataSourceBase.ts` (job-level paging, and the connector-level loop at lines 573–607 shared by every paging scheme). The proof output is in `JsonProofProvider.ts` line 376.

**What happens.** If a vendor answers a page request with the same cursor it was given, or keeps sending the same page whatever page number is asked for, the SDK keeps asking. In the test, a proof listed one user 25 times, once per page the mock served. The SDK itself has no limit. A mock vendor that never stopped, and answered instantly, reached page 2,795 within five seconds. A real vendor would be slower, but nothing in the SDK stops the loop. We don't know how often real vendors repeat a cursor; we found this by asking what happens if one does, and a picker request would keep running and growing in memory until something else stopped it.

**Why it matters.** Proofs are compliance evidence that auditors review. A proof that lists one user 25 times overstates who has access, and a reviewer may not notice. A vendor outage or bug is enough to cause this. No attacker is needed.

**How to reproduce.** Tests `lists each user once in a proof when the vendor repeats its cursor`, `lists each user once in the picker when the vendor repeats its cursor`, `stops paging the picker when the cursor stops changing`, `page-number paging stops when the vendor sends the same page again`.

**Suggested fix.**
- Job-level paging raises an error when the next cursor equals the one just requested.
- The connector-level loop stops when a cursor repeats or a whole page of rows repeats, and after `MAX_CONNECTOR_PAGES` (10,000). It returns the rows collected so far and logs a warning.

**Risk of the fix.** Low or very low.
- A vendor whose cursor legitimately stays the same between pages would stop syncing. We know of none, and the error names the data set and the cursor.
- Two consecutive pages with identical rows now end paging early.
- A data set above 10,000 pages is cut off. Raise the limit if needed.

## What we did not test

Hyperproof's hosted sync service and app, the `integration-sdk` package beyond the paths above, and real vendor connectors. Passing tests show these findings are closed, not that the SDK is secure.

## What we can send you

The test files, one patch per fix, the AppMap recordings before and after each fix, and a short video. All of it is in a private repository. We can give your team access or send it as a file.

Elizabeth Lawler
Founder, AppMap · elizabeth@appmap.io
