# Architecture

## Overview

```
data/cfm-<year>-<volume>.json ──┐
                                   ▼
GitHub Actions (weekly) ──► scripts/generate-podcast.js ──► podcast.xml / liahona.xml / web.xml
                                   │                              │
          Church study pages ◄─────┤                              ▼
          eBible.org listing ◄─────┘                 committed to main by the bot
```

## Components

- **Schedule** (`data/cfm-<year>-<volume>.json`): one entry per week with inclusive `start`/`end`
  (Monday–Sunday), a `label`, a `reading` string, and optional `topic`, `chapterReading`, and explicit `lessonUri`. The active schedule is selected by inclusive lesson dates, not the calendar year.
- **Generator** (`scripts/generate-podcast.js`): picks the week for a date, expands `reading` into
  chapters, resolves an audio URL per chapter, and writes three RSS 2.0 files to the repo root. Previous entries are retained by stable media URL/GUID; unchanged reruns preserve the build date.
  Exports its pure helpers for testing; only runs `main()` when executed directly.
- **Workflow** (`update-podcast-feeds.yml`): checks the schedule offline, generates
  the current week, and commits changed feeds to `main`.
- **Check workflow** (`check.yml`): offline syntax check and unit tests on every PR.

## Data sources

| Feed | Source | Resolution |
|------|--------|------------|
| `podcast.xml` | Church study pages | `meta.audio[].mediaUrl` for the lesson, each chapter, and each linked non-scripture page |
| `liahona.xml` | Same study pages | The subset of linked pages under `/general-conference/`, `/liahona/`, or `/magazines/` |
| `web.xml` | `ebible.org/eng-web/audio/` directory listings | Chapter N is the Nth unique `.mp3` in the book's listing |

## Episode metadata

- Show names share Second Witness branding while distinguishing the three feeds.
- The source page’s matching embedded metadata supplies titles, audio references, and optional structured author attribution. Descriptions combine factual source identity, assigned readings, inclusive study dates, and visible, clickable original publisher-page links (as escaped HTML in the RSS description, plus the standard item link). They do not copy source summary prose or require an LLM.
- Archive items with known legacy weekly-only descriptions are enriched from existing RSS data without extra network requests; unavailable historical authors are omitted rather than inferred. The media URL/GUID stays unchanged, and unchanged re-runs retain the build date.

## Failure behavior

- Only the current week requires live requests. Offline tests check the supported schedule and parser.
- A failed chapter or lesson fetch fails the run before any feed is written, so the previous feeds stay live.
- A failed WEB resolution is non-fatal: `web.xml` is left as-is and the official feeds still publish.
- A failed linked-asset fetch is skipped with a warning.

## Known limitations

- Pearl of Great Price readings (Moses, Abraham) are not supported; those weeks are all in the past.
- 2027 Easter and Christmas have explicit Bible chapter selections from the official lessons. Earlier unsupported topical weeks still throw.
- `enclosure length` is always `0` because file sizes are not fetched.
- The WEB feed excludes Joseph Smith—Matthew because the World English Bible does not contain it.
- Schedules currently cover the 2026 and 2027 curricula; add the next schedule before its first Monday.
- The Church study pages embed undocumented metadata that may change without notice.



## Cover artwork

`artwork/` contains one original 3000 × 3000 opaque sRGB JPEG and one 144 × 144 RSS
thumbnail for each show. Stable GitHub Pages HTTPS URLs appear in channel
`itunes:image` and standard RSS `image` metadata, respectively. Artwork is selected
by feed filename; no upstream image lookup is required. A separate manually
verified `data/episode-artwork.json` registry selects episode-level iTunes images
for approved single-speaker talks and eligible articles, including exact archived
talk mappings when attribution is missing. Credits include the original image
source, creator and license. Unapproved or ambiguous items inherit the show cover.
Images are linked unmodified from Wikimedia Commons, so client support and
image cropping may vary; no publisher requests or image downloads are needed.
It never affects audio enclosures or GUIDs. The normal feed-generation workflow applies
the metadata; the WEB feed continues to retain its previous version when audio
resolution is unavailable.

## Metadata-only publishing

The generator has a separate offline branch to validate all three existing feed
documents before writing any, then render their current channel metadata and
eligible legacy descriptions, approved episode artwork and credits. Existing item ordering, source links, enclosures
and GUIDs are retained; no publisher fetch, schedule advancement or new episodes.
An unchanged refresh is byte-identical and the build date is preserved. A changed
build date alone is not evidence of a newly published lesson week. Both full and
metadata-only publishing share a workflow concurrency group, and publication fails
rather than rebasing stale feed generation onto a concurrent main update.

## RSS interoperability (first phase)

Channel metadata includes the stable Atom self URL, iTunes category (Religion &
Spirituality / Christianity), Second Witness curator attribution, clean-content
classification, episodic type, language, artwork, and namespace declarations.
Contact/owner details require the owner's approval and are not fabricated.

New episode GUIDs receive an RFC-style UTC publication date when generated. A
stored date is authoritative on all subsequent runs, even if the episode recurs
in a different study week. For legacy items without dates, the publisher workflow
checks complete local first-parent Git history: the first commit containing that
GUID in that feed provides the first **recorded Second Witness publication**,
not a date from the original publisher or exact Pages deployment timestamp. If
no reliable history is available the legacy date remains absent. Metadata-only
mode can backfill these dates without fetching publisher audio or webpages.

Remaining #10 work: verify MIME type, byte size and duration from authorized
publisher metadata/headers, handle unavailable values, and validate actual
podcast apps. Legacy zero enclosure lengths are not represented as measured sizes.
