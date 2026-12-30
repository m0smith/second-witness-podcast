# Runbook

## Routine operation

The **Update podcast feeds** workflow runs Mondays 07:15 UTC. No manual action is needed. To run
out-of-band: Actions → *Update podcast feeds* → *Run workflow* on the main branch.
Choose **metadata-only** (the default) to refresh artwork and descriptions without
contacting any content publishers. Choose **full** only when publisher access is
authorized and a current-week refresh is needed. The scheduled run uses full generation.
A metadata-only update does not advance the published lesson week.

## The weekly run failed

1. Open the failed run and find which step failed.
2. **Validate schedule and generator offline** failed — run `node --test "test/*.test.js"` and check the failing reading or parser test.
3. **Generate current feeds** failed — reproduce with `node scripts/generate-podcast.js --date YYYY-MM-DD`.
   Check the study page for embedded `meta.audio`, its canonical URL and lesson body links.
4. **Publish** failed on push — usually a non-fast-forward race; re-run the workflow on current main. Do not rebase obsolete generation.
5. Fix on a branch via PR. Do not hand-edit feeds. Re-run the workflow after merge.

Existing feeds stay in place while a run is failing, so subscribers see the previous week's content.

## WEB feed is stale

Expected when eBible.org denies or changes its directory listing; the workflow log shows
`WEB audio unavailable`. The official feeds are unaffected. Investigate `resolveWebAudio` when convenient.

## Yearly rollover (new manual / year)

1. Add a new `data/cfm-<year>-<volume>.json` from the official manual table of contents; set
   `"verified": false` until spot-checked against Gospel Library.
2. Include exact lesson links (lesson numbering may differ from chronological order); the generator automatically discovers curriculum files and chooses the matching date range.
3. Add any new books to `BOOKS`, `BOOK_CHAPTERS`, and, for WEB audio, the book-name map.
4. Check that the new curriculum starts immediately after the previous curriculum ends, even if it starts in December. Update the supported date range in tests and year-specific documentation.
5. Add tests, open a PR, confirm CI passes, and verify at least the first and last week locally. A repeated run should not add duplicate GUIDs or change the build date when content is unchanged.

## Testing a change safely

```bash
node --test "test/*.test.js"
node scripts/generate-podcast.js --metadata-only
# With authorized upstream access only: node scripts/generate-podcast.js --date 2026-10-12
git diff --stat            # inspect the feed changes
git checkout -- podcast.xml liahona.xml web.xml
```


## Publication dates

The workflow fetches complete repository history from GitHub to recover missing
legacy dates using the first mainline feed commit containing their GUID. This
does not make upstream Church/eBible requests. The stored date stays stable as
long as the GUID is the same. If history is unavailable (for example a shallow
checkout), the legacy field is left unset; do not guess a publication date.
