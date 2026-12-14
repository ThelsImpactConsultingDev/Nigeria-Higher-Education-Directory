# Nigeria Higher Education Directory

A plain HTML/CSS/JS site listing programmes across Nigerian universities,
colleges of education, polytechnics, monotechnics, colleges of health and
schools of nursing & midwifery — search by programme, filter by state, zone
and ownership, and compare up to 3 listings side by side.

No build step, no server-side code, no CI pipeline. The page fetches its
data live from a Google Sheet on every load — edit the sheet and reload,
nothing to regenerate.

## Files

```
index.html               the page — markup only
css/styles.css            all styling, including the mobile/tablet breakpoints
js/app.js                 fetches + parses the Google Sheet CSVs, filtering, search, sorting, compare tray, render logic
js/feedback.js            the recurring feedback popup — see "Feedback" below
not-available.html        unused leftover page; nothing links to it anymore (see "Known data gaps")
data/source.xlsx          legacy dataset, no longer read by the app (kept for reference)
assets/logo.png           site logo / favicon
```

## Running it locally

`index.html` fetches CSV data with `fetch()`, which browsers block on a
plain `file://` double-click (no CORS on local files). Serve the folder
instead:

```
python -m http.server 8000
```

then open `http://localhost:8000`. If you forget and open the file directly,
the page shows an on-page error telling you the same thing rather than
failing silently.

## Editing the data

The data source is this Google Sheet:
https://docs.google.com/spreadsheets/d/1avOTwMrleCgP1u3SudnBcWhQRTQwid8Vkk6UJ2pFnOU/edit

It has 6 tabs, each mapped to one category in `SHEET_SOURCES` in `js/app.js`:

| Tab                     | Category                      | Columns read                                                                 |
| ----------------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| `University`            | Universities                  | Universities, Faculties, Programmes, State, Website Faculties, Type of Proprietary |
| `Polytechnic`           | Polytechnics                  | Polytechnics, Schools, Programmes, Programm Type, State, Website Schools, Type of Proprietary |
| `College of Education`  | Colleges of Education         | Colleges of Education, Schools, Programmes, Programm Type, State, Website Schools, Type of Proprietary |
| `Monotechnics`          | Monotechnics                  | Monotechnis, Programmes, Programm Type, State, Website Schools, Type of Proprietary |
| `College of Health`     | Colleges of Health            | Colleges of Health & Technology, Programmes, Programme Type, State, Website Programs, Type of Proprietary |
| `Nursing and midwifery` | Schools of Nursing & Midwifery | Schools of Nursing and Midwifery, Programmes, Program Type, State, Website Programs, Type of Proprietary |

Column names must match the sheet headers exactly (including the existing
spellings such as `Programm Type` and `Monotechnis`).

Monotechnics, Colleges of Health and Nursing & Midwifery have no
Faculty/School/Department column in the sheet (hence no `unit` entry in
their `columns` mapping above), so the app hides that field entirely for
those three — both the filter dropdown and the card/compare line — rather
than showing it blank. See `unitApplies()` in `js/app.js` if a unit column
is ever added for one of them; it'd need removing from the
`NO_UNIT_KINDS` set there.

To edit: open the sheet, edit the relevant tab, done — the site re-fetches
on every page load, no re-publish step needed. If you rename a column
header, update the matching entry in `SHEET_SOURCES` (`js/app.js`) to match,
or that field will just come through blank.

**The sheet must stay published to the web** (`File > Share > Publish to
web` → Entire Document → CSV). Plain "Anyone with the link" sharing is not
enough on some Google accounts — Workspace/managed accounts can silently
require sign-in for viewers even when the share dialog looks fully public.
Publish to web bypasses that and is what the app actually fetches from
(see `SHEET_KEY`/`sheetCsvUrl()` in `js/app.js`). If a tab's `gid` changes
(e.g. the tab is deleted and recreated), update it in `SHEET_SOURCES` — find
the new value by clicking the tab and reading `?gid=...` out of the browser
URL bar.

- **State** must be one of the 36 states or a recognized spelling of the
  FCT (`FCT (Abuja)`, `FCT`, `Federal Capital Territory`, `Abuja` — see
  `STATE_ALIASES` in `js/app.js`). Anything else fails loudly (an on-page
  error naming the row and the typo) instead of shipping a mis-zoned or
  silently dropped listing. **Zone is not read from the sheet** — the app
  derives it from State on load, so a listing can never end up with a
  state/zone that disagree, even though the sheets do carry their own
  (sometimes inconsistent) zone column.
- **Proprietorship/Propriety/Type of Proprietary** should be `Federal`,
  `State`, or `Private` — anything else won't match the ownership filter
  checkboxes.
- **Programme Type** (Colleges of Education only) can be left blank; it
  falls back to "Not specified", same as Universities and Polytechnics,
  which don't have this column at all.
- **Website** values may include `http://`/`https://` already — the app
  strips it before storing, since the card/compare views add `https://`
  themselves.
- Add a new institution by just adding rows for it; there's no separate
  place to register an institution name.

## Known data gaps

- **Cut-off marks** — not sourced; the UI shows "coming soon".
- **Accreditation status** — not sourced; the UI shows "coming soon".
- **Award type** — only colleges of education carry a real one; universities
  and polytechnics show "Not specified".
- **Websites** — missing for some institutions. A listing with no real
  website (or a placeholder value like "N/A"/"Unavailable", see
  `NOT_AVAILABLE_WEBSITE_VALUES` in `js/app.js`) shows a disabled, greyed-out
  "Visit site (Coming soon)" button instead of a link.
- **Polytechnics** — website column is still the old `WEBSITE` header and has not
  been re-verified/updated like the Universities and Colleges of Education tabs were.

## Feedback

The popup in the bottom corner (`js/feedback.js`) asks a short set of
questions and, on submit, sends the response to two places at once:

- **Email** — `researchdata.thels@gmail.com`, via FormSubmit.co (no account
  needed). FormSubmit requires clicking a one-time confirmation link sent to
  that address the *first* time a submission is ever sent to it — until
  that's clicked, submissions are silently dropped rather than delivered.
- **Google Sheet** — [Nigeria Higher Ed Directory — Feedback
  Responses](https://docs.google.com/spreadsheets/d/1g6y1VjLL-v6H2ErRd5m9_Bg2hIBh2fAATUjKBkcCFsg/edit),
  via a small Apps Script "web app" deployed from that sheet (`Extensions >
  Apps Script`, deployed as "Execute as: Me" / "Who has access: Anyone"; the
  deployed URL is `SHEET_ENDPOINT` in `js/feedback.js`). It runs under
  whichever Google account deployed it — if that account changes or the
  deployment is deleted, this copy silently stops while the email keeps
  working, since the Sheet write is a fire-and-forget secondary call that
  never blocks the email send.

The popup itself first appears 3 minutes after a visitor's first ever visit,
then every 3 minutes after that, until they submit (tracked in
`localStorage`, key `nhedFeedbackDone`). That cycle is anchored to a stored
clock timestamp (`nhedFeedbackStart`), not just an in-tab timer, so it keeps
counting across reloads, closed tabs and return visits days later — a
visitor who comes back overdue sees it immediately rather than waiting out
a fresh 3-minute cycle.

## Deploying

Static files — push this repo and point GitHub Pages / Netlify / Cloudflare
Pages at the repo root (no build command, no output directory override
needed). All of those serve over HTTP(S), so the `fetch()` calls to Google
Sheets work the same as they do locally under `python -m http.server`.
The page has no dependency on being served from any particular origin —
Google's published-CSV endpoint sends permissive CORS headers.
