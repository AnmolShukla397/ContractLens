# ContractLens

A review workbench and CI-friendly CLI for structural OpenAPI compatibility changes.

![ContractLens workbench](qa/workspace-1440.png)

## Why it exists

API consumers discover broken contracts too late. ContractLens gives maintainers a repeatable baseline/candidate review, concrete finding locations and a portable report before a release.

## What works

- Compare two OpenAPI 3.0/3.1 JSON contracts, with direction-aware input/output checks.
- Detect removed operations, new required inputs, lost response guarantees, media/status removal, enum changes and new authentication requirements.
- Surface composition, external/cyclic references and changed constraints for manual review instead of silently calling them safe.
- Filter findings, mark them reviewed, keep a review note and rerun a candidate. Reviewing never changes severity.
- Export Markdown, CSV summaries and a complete JSON account backup.
- Run the same comparison engine through the CLI; use its exit code in CI.

## Smoother comparison flow

The front-page liquid lens follows the local pointer with time-based damping, velocity-aware deformation and a gently settling boundary. It enters without a corner jump and stops updating when idle or hidden. Keyboard/touch Reveal changes and reduced-motion behavior remain available. See qa/liquid-flow/README.md for the focused checks and before/after evidence.

## Run the included build

Install **Node.js 24 or newer**. No API key, Python, database service or global npm package is required.

```sh
cd contractlens
npm start
```

Open [http://localhost:8941](http://localhost:8941). The release ZIP includes a prebuilt server, so `npm start` works without installing dependencies. Use the sample workspace for invented data, or create an account. Accounts and records persist in `.data/workspace.sqlite3` across restarts. Sign out through the profile menu.

If the port is occupied, set `PORT=8951 npm start` and open that local port. `APP_DB=/absolute/path/workspace.sqlite3` selects another database file. The local server deliberately binds only to loopback.

## Build from source

```sh
npm ci
npm test
npm run build
npm start
```

After editing source, run `npm run build` again; the local server reloads the built worker. `npm run dev` starts the same local server and is not a source hot-reload compiler. Do not run npm with sudo. If your global npm cache is not writable, use `npm ci --cache /tmp/contractlens-npm-cache`.

## Command line

```sh
node cli.mjs examples/baseline.json examples/candidate.json
node cli.mjs examples/baseline.json examples/candidate.json --markdown > report.md
```

The included Parcel API pair is a small, reproducible example. From the repository root, run:

```sh
node cli.mjs examples/baseline.json examples/candidate.json --markdown
```

It compares version `1.0.0` with `2.0.0` and reports:

| Location | Finding | Why it matters |
| --- | --- | --- |
| `GET /health` | Breaking: operation removed | Existing callers can no longer use this documented operation. |
| `GET /parcels / query:limit` | Breaking: required parameter added | Callers that omit `limit` no longer satisfy the contract. |
| `GET /parcels / response 200 application/json.status` | Breaking: response guarantee removed | Clients can no longer rely on `status` being present. |
| `GET /parcels / response 200 application/json.status` | Breaking: response property removed | The candidate schema no longer describes the `status` field. This is a separate finding from the lost required guarantee. |
| `GET /tracking` | Addition: operation added | This is informational and does not count as a breaking finding. |

The Markdown summary starts with **4 breaking findings · 0 manual-review findings · 1 additions**. The CLI exits with status `1` because at least one breaking finding was detected. The report is a structural check against the supported rules; review its scope statement before treating it as a release decision.

## Scope and limits

JSON only. OpenAPI 3.0 and 3.1 only. No YAML, external reference fetching, runtime endpoint testing, client SDK validation or complete JSON Schema theorem proving. Maximum 220,000 characters per contract, 800 paths and 1,200 operations. Absence of findings means the implemented rules found none; it does not prove complete compatibility. Reviewed findings retain their severity. CLI exit codes: 0 = no detected breaking findings, 1 = breaking findings, 2 = invalid input or usage.

## Architecture

- React 19, native forms/dialogs and CSS/Canvas/Web Animations for the interface.
- Original motion components under `web/fx`. Liquid cursor reveal, two-sided 3D contract flip and a click-driven review path.
- Node.js 24 HTTP server, Node SQLite and Web Crypto; no external auth provider.
- Pure JavaScript engine in `lib/engine.mjs`, shared by the interface, API and CLI.
- esbuild bundles static assets into a self-contained worker in `dist/server/index.js`.
- Local font files and their OFL licenses are included. Dependency licenses are collected in `THIRD_PARTY_NOTICES.md`.
- No third-party scripts, analytics, remote fonts or AI requests run in the browser.

## API

All routes live under `/api`. Signup/login/demo return the account and a CSRF token; keep the HttpOnly session cookie and send the token as `x-csrf-token` on authenticated mutations. The JSON account API is same-origin.

| Route | Purpose |
|---|---|
| `POST /signup` | Create an account with name, email and password (8–128 characters) |
| `POST /login` | Sign in with email and password |
| `POST /demo` | Create a separate sample workspace |
| `GET /me` | Restore account and CSRF token |
| `PATCH /profile` | Update the workspace name |
| `POST /logout` | Revoke the session |
| `GET /records` | List this account's records |
| `POST /records` | Create and validate a domain record |
| `GET /records/:id` | Read an account-owned record |
| `POST /records/:id/actions` | Apply a domain action with version and requestId |
| `DELETE /records/:id` | Delete with the current version |
| `GET /export` | Download a CSV summary |
| `GET /export?format=json` | Download a complete account-data backup |

`POST /api/records` accepts `{title,before,after}`. Actions: `review` with `findingId`, `rerun` with `after`, `note` with `note`.

Every action includes `action`, the saved integer `version`, and a unique `requestId`. Repeating the same request is idempotent. Conflicting edits return 409; reload the record before trying again. Unknown/private IDs return 404. Validation errors return 422. Missing authentication returns 401. Rejected origin/CSRF checks return 403.

## Quality checks

`npm test` runs 14 engine, CLI and domain regression tests with Node's test runner. CI runs source installation, tests and a production build on Node 24. Collection-level tests additionally cover authentication, authorization, browser journeys, responsive layouts and the motion components; see `qa/VERIFICATION.md` for the observed results and limits.

Reduced motion removes travel and continuous animation. Keyboard/touch controls provide alternatives to pointer-driven effects. The native pointer is never replaced. Effects do not delay data operations.

## Repository

[GitHub source](https://github.com/AnmolShukla397/ContractLens). Source, reproducible examples, tests and a runnable prebuilt distribution are included.

## 1.1 update

Findings now include expandable operation context from both saved source contracts. Existing saved data uses the same schema. Keep `.data` when upgrading.
