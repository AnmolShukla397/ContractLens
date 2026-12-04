# Release verification

Checked locally on 30 November 2026 with Node 24.20.0 and headless Google Chrome through Playwright 1.62.1. Tests exercised the built application, not isolated static mockups.

| Check | Observed result |
|---|---|
| Engine, CLI and domain tests | 37 passed: ContractLens 14, TraceHarbor 10, Pipewright 13 |
| Fresh source installation | All three `npm ci --ignore-scripts` installations succeeded with exact lockfiles |
| Clean source builds | All three production builds succeeded from temporary copies, using newly installed dependencies |
| Dependency audit at install time | npm reported zero known vulnerabilities for each app's installed dependency tree; this is not an independent security audit |
| API regressions | 15 groups passed: validation, authentication, account isolation, CSRF/origin, idempotency, concurrency, domain actions, exports, profile, deletion and persistent sign-in |
| Browser journeys | All three workflows passed, including new records, edits, downloads, dialogs, signup, reload and sign-in |
| Concurrent sessions | All three projects stay signed in within one browser context using separate cookie names |
| Responsive layout | Public pages and workspaces checked at 1440, 768 and 390 px; no document horizontal overflow |
| Design inspector | Final public reports: zero FAIL for all three, with documented warnings and an intentional `few-pictures` allowance for these code/Canvas-led product demonstrations |
| Motion | All ten effects exercised in actual pages; keyboard alternatives, interruption, particle completion and reduced-motion fallbacks passed |
| Cursor | Native pointer retained; no full-page fake cursor or target-displacing magnetism |
| Browser errors | No page errors in the completed journeys/motion checks |
| Prebuilt distribution | Each app starts in a temporary folder containing no node_modules |
| Restart persistence | Saved record, existing session and account sign-in survived an actual server stop/start for every app |
| Local hostnames | Prebuilt release checks used localhost with an Origin header; ordinary browser/API checks used 127.0.0.1 |
| Skills | Ten packages passed Skill Creator quick validation and metadata length checks; all ten installed into the requested local Codex skill directory |

A 90-frame local headless Chrome sample on the TraceHarbor hero recorded about 16.7 ms median frame spacing and no frames over 50 ms in the completed motion run. See `tests/motion-results.json`. This is one local observation, not a promise of 60 fps on every phone or GPU. WebGL has a fallback, DPR is capped, and continuous rendering pauses offscreen/when hidden.

## Reproduce

From a project folder:

```sh
npm ci
npm test
npm run build
npm start
```

From the collection root, start all three with `node launch.mjs`, then use another terminal:

```sh
node tests/api.mjs
cd tests
npm ci
npx playwright install chrome ffmpeg
npm run browser
npm run motion
```

The tests create invented accounts/records. Use disposable database files when running regression suites against your own local service. `node tests/release.mjs` creates its own temporary prebuilt-only runtime copies and databases on ports 9151–9153 and shuts them down afterward. `tests/record-preview.cjs` records the real public interactions when Playwright's FFmpeg runtime is available.

## Visual review and limits

Actual screenshots are under each `qa` folder, with a contact sheet of the desktop/tablet/phone design captures. The collection's `SHOWCASE.html` links full-size originals and its short motion recording. All sample data is invented.

Design warnings are not hidden: the tools have dense code labels, intentional software surfaces and a broader scale than a five-size editorial site. They show working UI/Canvas rather than unrelated stock footage. Font substitutions and capped critique scores are recorded in `DESIGN.md`. This is a professional local technical release, not a claim of an Awwwards-level visual score, complete standard coverage, production hosting, universal glitch freedom or an external security review.

## Version 1.1 verification

The three unchanged engines still pass 37 tests. All 15 API regression groups and three browser journeys were rerun. Operation-context expansion and actual workflow duplication are now in the browser checks. The motion suite was updated for the finite GPU text dissolve and still passes all ten effects/reduced-motion checks. Prebuilt-only restart persistence was rechecked for all three. Read UPGRADE-1.1.md for the scope; schemas and dependency entries are unchanged.
