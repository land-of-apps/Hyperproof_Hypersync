# Steps to replicate: Hyperproof Hypersync SDK

One section per finding in `REPORT.md`. Each gives the test that shows it, the command that runs and records just that test, the saved recording, and what to look for. Do steps 1 and 2 of `setup/SETUP.md` first (build the image, install the project). Run every command from the project folder.

The tests assert what a caller should see, so on the published code (`main`) a finding's test **fails**. On `appmap-fix` it passes; `fix-evidence/` holds that recording. Recordings land in `tmp/appmap/`.

Record every test at once:

```sh
./appmap-analysis/setup/run-node.sh . "npx appmap-node npx jest"
```

## 1 · Medium · A vendor that repeats its cursor puts one user into a proof 25 times

From the report: **File:** [src/hypersync/JsonProofProvider.ts:376](../src/hypersync/JsonProofProvider.ts#L376) · **Evidence:** failing test `lists each user once in a proof when the vendor repeats its cursor`; count and recorded values ([evidence](evidence/lists_each_user_once_in_a_proof_when_the_vendor_repeats_its_cursor.appmap.json))

- **Test:** `lists each user once in a proof when the vendor repeats its cursor` in `src/hypersync/appmapScenarios.test.ts`
- **Run and record just this test:**

  ```sh
  ./appmap-analysis/setup/run-node.sh . "npx appmap-node npx jest src/hypersync/appmapScenarios.test.ts -t \"lists each user once in a proof when the vendor repeats its cursor\""
  ```
- **Saved recording:** `evidence/lists_each_user_once_in_a_proof_when_the_vendor_repeats_its_cursor.appmap.json`
- **After the fix:** check out `appmap-fix` and run the same command; the test passes. `FIXES.md` names the matching recording in `fix-evidence/`.
- **What to look for:** the report section above names the events and recorded values; open the recording in the AppMap extension, or print its calls with the appmap-analyze skill's `analyze.mjs tree <recording> --params`.

## 2 · Medium · The same repeat fills a picker with 25 copies of one name

From the report: **File:** [src/hypersync/RestDataSourceBase.ts:607](../src/hypersync/RestDataSourceBase.ts#L607) · **Evidence:** failing tests `lists each user once in the picker when the vendor repeats its cursor` and `stops paging the picker when the cursor stops changing`; count and recorded values ([evidence](evidence/lists_each_user_once_in_the_picker_when_the_vendor_repeats_its_cursor.appmap.json))

- **Test:** `lists each user once in the picker when the vendor repeats its cursor` in `src/hypersync/appmapScenarios.test.ts`
- **Run and record just this test:**

  ```sh
  ./appmap-analysis/setup/run-node.sh . "npx appmap-node npx jest src/hypersync/appmapScenarios.test.ts -t \"lists each user once in the picker when the vendor repeats its cursor\""
  ```
- **Test:** `stops paging the picker when the cursor stops changing` in `src/hypersync/appmapScenarios.test.ts`
- **Run and record just this test:**

  ```sh
  ./appmap-analysis/setup/run-node.sh . "npx appmap-node npx jest src/hypersync/appmapScenarios.test.ts -t \"stops paging the picker when the cursor stops changing\""
  ```
- **Saved recording:** `evidence/lists_each_user_once_in_the_picker_when_the_vendor_repeats_its_cursor.appmap.json`
- **After the fix:** check out `appmap-fix` and run the same command; the test passes. `FIXES.md` names the matching recording in `fix-evidence/`.
- **What to look for:** the report section above names the events and recorded values; open the recording in the AppMap extension, or print its calls with the appmap-analyze skill's `analyze.mjs tree <recording> --params`.

## Browse the recordings

The AppMap command-line tool has a small web interface for looking through recordings: a
dashboard, the endpoints, the hotspots (where time went), and each recording's call tree.
First build each folder's index (once, and again after adding recordings); without it `query ui` stops with "query DB not found". From the project folder:

```sh
npx @appland/appmap@latest index --appmap-dir appmap-analysis/evidence && npx @appland/appmap@latest query ui --appmap-dir appmap-analysis/evidence
npx @appland/appmap@latest index --appmap-dir appmap-analysis/fix-evidence && npx @appland/appmap@latest query ui --appmap-dir appmap-analysis/fix-evidence
npx @appland/appmap@latest index --appmap-dir appmap-analysis/fresh-evidence && npx @appland/appmap@latest query ui --appmap-dir appmap-analysis/fresh-evidence
npx @appland/appmap@latest index --appmap-dir appmap-analysis/traces && npx @appland/appmap@latest query ui --appmap-dir appmap-analysis/traces
npx @appland/appmap@latest index --appmap-dir tmp/appmap && npx @appland/appmap@latest query ui --appmap-dir tmp/appmap    # anything you recorded yourself
```

`evidence/` holds the recordings behind the findings, `fix-evidence/` the same scenarios after
the fix, `fresh-evidence/` a second run, and `traces/` every recording from the last runs.

It opens in your browser. Add `--port 4000` for a fixed address, or `--no-open` when an agent
starts it for someone else. It runs only on the computer that starts it (localhost), so the
person looking has to be on that computer. To share with someone elsewhere, use the videos or
the diagram pages. From the command line, or for an agent: `appmap query tree <recording>`,
`appmap query hotspots`, and `appmap query mcp` (the same queries as tools for an AI agent). To give Claude Code those tools for an indexed folder:
`claude mcp add appmap-query -- npx -y @appland/appmap@latest query mcp --appmap-dir <folder>`.
