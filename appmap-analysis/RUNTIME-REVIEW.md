# Runtime review: Hyperproof Hypersync SDK

@dividedmind: for your review. Code tested: `aedce2f`, still upstream's latest on 25 Nov 2026.

## How to read this review

**Rafał: please review this before anything goes to the company.** Each report has four sections:

1. **Runtime check.** Was each finding found or confirmed by running the code? And would it still show with the AppMap recorder switched off?
2. **Coverage.** The defect classes that runtime tools look for, and whether this analysis covered each one:
   - **IAST** (inside the app while tests run)
   - **RASP** (inside the app in production, blocking attacks)
   - **DAST** (from outside, over HTTP)
   - runtime reliability
3. **Exploitability confidence** for each issue.
4. **Questions for you.** These include the untested candidates.

**Coverage key:** **Found** = a finding came out of this class. **Clean** = a passing scenario test covers it. **Not tested** = applies to this project but was not tried (a gap). **N/A** = doesn't apply to this kind of project.

**Exploitability confidence** is how sure we are that an attacker could use the defect in a real deployment. It is separate from whether the defect is real: every finding listed here was reproduced on 25 Nov 2026.
- **High:** default setup, a clear attacker path, and the behavior doesn't depend on our mocks.
- **Medium:** real, but needs a precondition we did not verify, such as attacker position, a non-default mode or how the real tool behaves.
- **Low:** depends on behavior our mock invented, or on an attacker who would already have bigger options.

The draft disclosure for the company is next to this file: `DISCLOSURE-DRAFT.md`. Nothing has been sent.


## 1. Runtime check

| # | Finding | Runtime evidence | Found or confirmed | Without recorder | Rerun 25 Nov |
| --- | --- | --- | --- | --- | --- |
| N1 | Vendor token follows a next-page URL to another host | recorded request to second host, token attached | found (fresh run) | yes | fails on main, passes on fix |
| 1 | Repeating cursor puts one user in a proof 25 times | recorded calls (25 × `paginateRequest`) | found | yes | same |
| 2 | Same in the picker; page-number paging too; no limit | recorded calls | found (fresh run) | yes | same (3 tests) |

"25" is where our mock stopped. The loop itself has no limit: an instant mock reached page 2,795 in 5 s.

## 2. Coverage

This is an SDK for building vendor connectors.

| Class | Technique | Status |
| --- | --- | --- |
| Secrets sent to the wrong host | IAST | **Found** (N1). Token absent from error text: **Clean** |
| Requests to private hosts (SSRF) | IAST, RASP | **Clean**: egress guard refuses IP literals and private hosts |
| **Values filled into vendor URLs** | IAST | **Not tested. Candidate.** `resolveTokens` puts criteria values (the user's own choices) into `dataSet.url` and query (`RestDataSourceBase.ts` lines 264–268). Whether values are escaped, so that `../` or `?` can't change the path, is unchecked |
| Rate limits | Reliability | **Clean** (429 reported, not partial data) |
| Non-JSON replies | Reliability | **Clean** |
| Unbounded paging | Reliability | **Found** (#1, #2) |
| Command, database injection | IAST, RASP | N/A |
| Authentication, authorization, CORS | DAST | N/A (SDK; the hosted service is out of scope) |

## 3. Exploitability confidence

| # | Suggested severity | Confidence | Why |
| --- | --- | --- | --- |
| N1 | Low | **Low** | Needs a tampered or wrong vendor reply. The egress guard blocks private targets, so only public hosts can receive the token |
| 1, 2 | Medium (evidence integrity) | n/a (no attacker) | Happens when a vendor misbehaves. How often real vendors repeat a cursor is unknown. The impact is on audit evidence, which is why it matters |

## 4. Questions for you

1. Write the URL-filling test: a criteria value containing `../admin?x=` should not change the path.
2. Is "evidence integrity" the right framing for #1–2, given that Hyperproof is a compliance product?
