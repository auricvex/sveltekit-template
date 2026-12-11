# AGENTS.md

Binding rules for every AI agent — and human — writing code in this
project. Read this file before your first change and re-check it
before you declare work done. Everything here is enforced by the
toolchain where possible; the rest is enforced by review.

This file is the complete set of rules for the repository. There is
no separate knowledge base checked in: everything binding is here,
and anything that is not here is still open.

## Non-negotiables (TL;DR)

- **No database, no auth in this template — by decision.** The
  backend boundary is the typed client in `src/lib/server/api/`.
  Bring your own backend and identity in the consuming project;
  do not grow either into the template.
- **Server-only code never reaches the client.** Anything under
  `src/lib/server/` (and `*.server.ts` route files) must never be
  imported by a `.svelte` component or client module. SvelteKit
  enforces this at build time; do not work around the error.
- **Pages never call `fetch` directly.** A service in
  `src/lib/server/api/` owns each backend's endpoints, validates
  what the backend returns, and surfaces structured `ApiError`s.
- **Stub data is explicit opt-in, never a silent fallback.**
  `API_STUB=true` or a configured `API_BASE_URL`; production with
  neither refuses to start. Never reintroduce a silent stub.
- **Backend error text never reaches users.** `ApiError` messages
  are generic; backend detail stays in `ApiError.detail` and
  server-side logs. Env validation errors never echo values.
- **Observability is spectro, off until configured, relay
  fail-closed.** No endpoint = console-only with one startup log
  line, never a localhost default. The browser relay ships with
  neither `relayAuth` nor `allowAnonymousRelay`; opening it is a
  deliberate, documented choice (§8), never a drive-by.
  `OTEL_EXPORTER_OTLP_HEADERS` is a server-only secret.
- **`src/lib/components/ui/` is vendored, CLI-owned output.**
  Never hand-edit it; add or update components with
  `bunx shadcn-svelte add <component>`, then check
  `tailwind-variants` is still `^4.1.0` (the registry downgrades
  it to `^3.3.0` silently).
- **The gate is the definition of done:** `just ci` green —
  lint, check, licences, unit + component tests, build, e2e.
  "It compiles" is not done. CI runs the same gate.
- **No secrets** in files, logs, or chat. No `.env` committed
  (`.gitignore` covers `.env*` except `.env.example`/`.env.test`).
- **Files ≤ 350 code lines** (vendored `ui/` exempt), small
  reviewable diffs, conventional commits, authored as
  Ade M Ramdani <auricvex@gmail.com> (see §11 if that is not you).

## 1. Principles: YAGNI and KISS

This is a template. Its value is that a new dashboard starts from
working conventions instead of a blank scaffold — every addition
must earn its place by being something consuming projects would
otherwise each reinvent, badly, under time pressure.

- Prefer the boring, proven option already in the stack over a new
  dependency. A new dependency is a supply-chain commitment every
  consumer inherits: it needs a licence the allowlist accepts, a
  maintenance pulse, and a reason the platform cannot do it.
- Delete the example, keep the boundary. The items slice exists to
  prove the patterns compile together; it is deletable in one
  commit (README documents how) and must stay that way. Example
  code that cannot be deleted is framework code in disguise.
- Explicit over implicit at every boundary: env is validated at
  startup, backend responses are validated at the client, form
  input is validated in the action. Fail fast with a clear error
  rather than degrade silently.
- No speculative abstraction. One backend, one client, services per
  resource. Generalise when the second real case arrives, not
  before.

## 2. Architecture and boundaries

```
src/routes/                 Pages. Thin: load, render, form actions.
src/lib/components/shell/   Sidebar, top bar, theme toggle, nav model.
src/lib/components/ui/      Vendored shadcn-svelte (CLI-owned).
src/lib/server/api/         Typed API client + services. Server only.
src/lib/items/              Example-slice types, logic, table.
src/env.ts                  Env definitions and validation.
src/instrumentation.server.ts  spectro server init + relay choice.
src/hooks.server.ts         spectro handle first, then app handle:
                            startup check, security headers.
src/hooks.client.ts         spectro browser init + handleError.
tests/                      Playwright e2e specs.
scripts/                    rename.sh, check-licenses.mjs.
```

Dependencies point one way: routes → shell/items components →
`#lib` utilities; routes' server files → `src/lib/server/api/`.
Nothing client-side imports `src/lib/server/`, ever — that is
where credentials, base URLs, and backend error detail live.

- **Routes stay thin.** A `+page.server.ts` loads through a
  service and returns data; a `+page.svelte` renders it. Business
  logic that needs a unit test belongs in `src/lib/` (pure, e.g.
  `src/lib/items/logic.ts`), not in a load function.
- **The API client is the only `fetch` caller.** `client.ts` owns
  the base URL, timeout, and `ApiError` shape; a service module
  per resource (e.g. `items.ts`) owns endpoints and response
  validation. Backend payloads are `unknown` until validated —
  never cast a response into a type and hope.
- **Mode resolution is pure and tested.** `config.ts` decides
  stub vs. remote from env; `hooks.server.ts` resolves it at
  startup (skipped while building, so the build never depends on
  runtime env) and fails fast on misconfiguration.
- **Imports use the `#lib` alias** from `package.json`
  (`#lib/...`), matching the shadcn-svelte aliases in
  `components.json`. No deep relative imports across `src/lib`.
- **Runes mode is forced** in `vite.config.ts` for project code.
  Write Svelte 5 runes (`$state`, `$derived`, `$props`); legacy
  reactivity syntax is a review rejection, not a style choice.
- **Kit 3 configuration lives in `vite.config.ts`.** SvelteKit 3
  no longer reads `svelte.config.js`; adapter, CSP, and compiler
  options are all in the `sveltekit()` call. Do not add a
  `svelte.config.js` expecting it to be read — it will be ignored
  silently, which is the worst kind of configuration.
- **Observability wiring is three files, one owner per surface.**
  spectro server `init()` lives only in
  `src/instrumentation.server.ts` (the only place relay auth is
  configured — there is no handle factory), browser `init()` only
  in `src/hooks.client.ts`, and native tracing
  (`tracing: { server: true }`) in `vite.config.ts` must stay in
  agreement with spectro's `sveltekit.nativeTracing` (default
  true). `OTEL_*` variables are spectro's surface: read and
  validated by spectro at startup, deliberately not declared in
  `src/env.ts`, so the same variable never has two definitions.
  The service-name placeholder is the project name in both init
  files (rename carries both); `OTEL_SERVICE_NAME` overrides the
  server only, because the browser cannot read server env — if
  it differs, the client literal must be updated to match.

## 3. Pinned stack

Versions are pinned in `package.json` ranges and resolved exactly
in `bun.lock`; CI installs `--frozen-lockfile`. The table is the
intent; the lockfile is the truth.

| Piece           | Choice                                                |
| --------------- | ----------------------------------------------------- |
| Framework       | SvelteKit 3 + Svelte 5 (runes), TypeScript strict     |
| Adapter         | `ADAPTER=vercel` (default, `nodejs22.x`) or `node`    |
| Package manager | Bun (CI pins 1.4.5; `engines.bun >= 1.4.0`)           |
| Styling         | Tailwind CSS v4 (`@tailwindcss/vite`)                 |
| Components      | shadcn-svelte, style `lyra`, base color `neutral`     |
| Icons / fonts   | Phosphor; Plus Jakarta Sans + JetBrains Mono          |
| Theme / toasts  | mode-watcher; svelte-sonner                           |
| Observability   | `@auricvex/spectro` 0.1.0 + `@opentelemetry/api` peer |
| Tests           | Vitest (server + browser-component), Playwright e2e   |
| Lint / format   | ESLint (warnings fatal), Prettier (tabs, width 100)   |
| Hooks           | lefthook (pre-commit lint, conventional commit-msg)   |
| Task runner     | `just` (justfile is the single entry point)           |

Known traps, learned the hard way:

- The shadcn registry pins `tailwind-variants ^3.3.0` and silently
  downgrades this template's `^4.1.0` on CLI runs. After any
  `bunx shadcn-svelte` run: check `package.json`, restore
  `^4.1.0`, reinstall, re-run the gate.
- Dependabot must use the `bun` ecosystem; `npm_and_yarn` cannot
  update `bun.lock` and every run fails as misconfigured.
- TypeScript majors are ignored by Dependabot on purpose:
  svelte-check and typescript-eslint lag TS majors. Verified
  2026-12-12 against TypeScript 7.0.2 (then latest): SvelteKit
  3.5.2 refuses it ("needs TypeScript 7.1 or later", and 7.1
  was beta/rc only), svelte-check 4.7.9 crashes loading it,
  and typescript-eslint 8.75 errors "does not support TS 7.0"
  (support is tracked for TS >= 7.1). The build alone passes,
  which is not enough. Stay on `^6.0.3`; take the major
  deliberately, in its own change, once TypeScript 7.1 is
  stable and svelte-check + typescript-eslint support it.

## 4. Commands

`just` is the single entry point; recipes wrap the `bun run`
scripts so local and CI commands cannot drift apart.

```bash
just setup     # once per machine: bun check, install, browser, hooks
just dev       # vite dev server
just lint      # prettier --check + eslint, warnings fatal
just check     # svelte-kit sync + svelte-check, strict
just licenses  # dependency licence allowlist (unknown fails)
just test-unit # vitest run (server + browser-component projects)
just build     # vite build (ADAPTER selects vercel/node output)
just e2e       # playwright test (builds + previews the app)
just test      # test-unit, then e2e
just audit     # bun audit: production + full-tree high+ gates
just docker-build # release image; docker-run :3000; compose-dev :5173
just fmt       # prettier --write
just fix       # eslint --fix, then formatting last
just ci        # the full gate, in CI's job groupings
just info      # toolchain versions against the pins
```

Bare `just` lists every recipe. Aliases: `c` check, `f` fmt,
`t` test, `d` dev.

## 5. Definition of done

- `just ci` green before push: lint, check, licences,
  test-unit, build, e2e. CI runs the same gate on every push to
  `main` and every pull request (docs-only changes are skipped
  by `paths-ignore`; code changes never are).
- Behaviour verified, not just compiled: a user-facing change is
  exercised in the running app or covered by an e2e spec that
  would fail without it.
- Tests travel with the change (§7), changelog entry under
  `Unreleased` in the same commit (§11), docs updated where the
  change makes them wrong.
- No file over the size limit (§6), no new `eslint-disable`
  without a named justification (§6), no secrets anywhere.

## 6. Code rules

- **≤ 350 code lines per file** (comments and blank lines
  excluded; vendored `src/lib/components/ui/` exempt, CLI-owned).
  Split along idiomatic seams — logic out of components, services
  per resource, shell pieces per concern. Measure with:

  ```bash
  grep -rcvE '^[[:space:]]*(//|/?\*|<!--|-->|$)' \
    --include='*.ts' --include='*.js' --include='*.svelte' src \
    | awk -F: '$2 > 350 {print}'
  ```

- **No `any`, no non-null assertions, no empty catches, no
  `console.log` in `src`.** ESLint enforces these with warnings
  fatal; fix the code, never disable a rule to make an error go
  away. The one scoped exception is upstream shadcn-svelte's
  `any` in the `WithoutChild`/`WithoutChildren` aliases in
  `src/lib/utils.ts`, disabled per-line there; any new
  `eslint-disable` needs the same kind of named justification.
- `console.warn`/`console.error` are for server-side operational
  logging only (stub-mode warning, API failures with backend
  detail). Never log secrets, credentials, or env values.
- Formatting is prettier's job (tabs, single quotes, width 100;
  `.editorconfig` mirrors it). Do not hand-format against it;
  `just fmt` before committing, lefthook checks staged files.
- Naming encodes the boundary: `*.server.ts` is server-only,
  `*.spec.ts` is a Vitest spec, `*.svelte.spec.ts` a
  browser-component spec, `*.e2e.ts` a Playwright spec. A file
  whose name lies about where it runs is a bug waiting for a
  build error — or worse, a credential in the client bundle.

## 7. Testing

Three layers, each proving what the others cannot:

- **Server unit** (`src/**/*.spec.ts`, node environment): pure
  logic, env/mode resolution, API client behaviour against a
  stubbed `fetch`. Fast; this is where edge cases live.
- **Browser-component** (`src/**/*.svelte.spec.ts`, Vitest
  browser mode on Chromium): components render and react in a
  real browser, not jsdom. Keep them about the component's own
  contract, not whole-page flows.
- **E2E** (`tests/*.e2e.ts`, Playwright): builds and previews
  the real app against stub data (`API_STUB=true`); never talks
  to a live API. Shell navigation, the example flow, security
  headers, and the stub banner are asserted here. A stray
  `.only` fails CI (`forbidOnly`).

Rules: `requireAssertions` is on — a test with no assertion is a
failure, not a pass. New server logic gets a spec, new components
a browser spec, new user flows an e2e. Deleting the example
slice deletes its tests with it; the shell and boundary tests
stay.

## 8. Security

- **Headers on every application response** from
  `hooks.server.ts`: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-Frame-Options: DENY`, `Permissions-Policy` with camera,
  microphone, and geolocation off. The one deliberate exception
  is spectro relay traffic (`/__spectro/v1/*`): spectro runs
  first in `sequence` and answers relay requests itself
  (`application/json`, `cache-control: no-store`), bypassing
  application hooks entirely — telemetry must not depend on
  application hook health. That is also why `relayAuth` is the
  only auth point for relay traffic.
- **Browser telemetry relay is fail-closed by default.** As
  shipped, neither `relayAuth` nor `allowAnonymousRelay` is set
  in `src/instrumentation.server.ts`: with no endpoint the relay
  answers `503`, with an endpoint it answers `403`
  (`relay_auth_not_configured`), each with a warn-once stderr
  line; browser telemetry is dropped until a choice is made.
  Session apps implement `relayAuth` validating their own
  session (application code; the template has no auth and ships
  no fake). `allowAnonymousRelay: true` is only for public sites
  with no sessions, after reading spectro's relay-security
  docs: anyone reachable can then submit telemetry, and the
  relay's limits bound abuse rather than prevent forged
  telemetry or upstream cost. Never set both (auth wins,
  anonymous is ignored — a silent no-op option is a trap), and
  never weaken this default in the template itself. The relay
  also requires request `Origin` to match the origin SvelteKit
  sees: adapter-node deployments need `ORIGIN` set to the
  public origin (or correct protocol/host headers), or relay
  requests fail `403` (`origin_rejected`) regardless of auth.
- **OTLP credentials are server-only.** The endpoint comes from
  `OTEL_EXPORTER_OTLP_ENDPOINT` and credentials from
  `OTEL_EXPORTER_OTLP_HEADERS`, both server environment only.
  The browser config has no credential fields; do not add one,
  do not put headers in a public env var, and do not loosen CSP
  `connect-src` for telemetry — the browser posts to the
  same-origin relay, already covered by `'self'`.
- **CSP in `vite.config.ts`** (`default-src 'self'`, SvelteKit
  nonces/hashes for generated inline code; `style-src` keeps
  `'unsafe-inline'` because components set inline style
  attributes). Loosen directives there, deliberately, when the
  app embeds third-party content — never by dropping the policy.
- **Env is validated, values are never echoed.** `API_BASE_URL`
  must be https in production (localhost excepted), credentials
  in the URL are rejected, and validation errors describe the
  problem without printing the configured value.
- **Errors are generic outward, detailed inward.** Users see a
  generic message; backend detail goes to `ApiError.detail` and
  server logs. Form actions return per-field validation errors,
  never raw backend text.
- **Vulnerabilities are reported privately** (SECURITY.md,
  GitHub private vulnerability reporting). Never open a public
  issue for a security problem, and never paste a secret into
  an issue, PR, or log to demonstrate one.
- **Workflow dispatch inputs are not secret** — they are visible
  in the run UI and logs. Secrets live in GitHub secrets (or the
  `production` environment) and reach steps as environment
  variables, never as dispatch inputs or command-line arguments.

## 9. Dependency policy

- `bun.lock` is committed and CI installs `--frozen-lockfile`:
  resolution changes are reviewed diffs, never CI surprises.
- Dependabot (weekly) groups minor+patch updates into one PR per
  ecosystem (`bun`, `github-actions`, `docker` for the base-image
  pins in `docker/app/Dockerfile`); majors arrive individually
  for a human to read. Commit prefixes: `deps` / `ci` with scope.
- **Licences are allowlisted** (`scripts/check-licenses.mjs`,
  run by `just licenses` and CI): every installed package —
  production and dev, because the whole tree ships into every
  consuming project — must declare an allowlisted licence
  (MIT, Apache-2.0, ISC, BSD, MPL-2.0, OFL-1.1 for fonts, …).
  Unknown fails. Adding a licence to the allowlist is a
  deliberate, documented decision in the same commit.
- **Audit weekly** (`.github/workflows/audit.yml`, `just audit`):
  production dependencies are a hard gate at every severity, and
  the full tree is a hard gate at high+ — a report-only tier
  tracks nothing, and the framework lives in devDependencies, so
  the production set alone is too small to mean safety. Moderate
  full-tree findings are reported without failing. Exceptions
  are named per advisory (`--ignore=<GHSA>`), never per package,
  each with a reason and a revisit date in the workflow header
  and here. Current exceptions: **none** — `bun audit` is clean
  at every tier. The 21 high + 1 moderate node-tar advisories
  formerly excepted here (dev-only adapter-vercel → @vercel/nft
  → @mapbox/node-pre-gyp chain, `tar@^7.4.0`, fixes only in
  tar 8) are fixed by the scoped override in `package.json`
  forcing `@mapbox/node-pre-gyp`'s tar to `^8.0.2`. That is
  safe here only because @vercel/nft loads node-pre-gyp for
  static-analysis bindings and nothing runs its install-time
  extraction: tar 8 removed the stream-pipe `extract()` API
  node-pre-gyp uses (`extract needs input or file`), so adding
  a native dependency that installs prebuilt binaries through
  @mapbox/node-pre-gyp requires removing or revisiting the
  override first. Remove the override as soon as the chain
  admits tar 8 on its own. The nested override stamps
  `bun.lock` as `lockfileVersion: 3`, which Bun 1.3 cannot
  read — that is why `engines.bun` is `>=1.4.0` (CI and
  Docker already pin 1.4.5); a flat override would keep the
  old floor but force tar 8 on every future dependency, which
  is the worse trade. An expired exception left in place
  is a policy failure, not a convenience.
- Adding a dependency: justify it against §1, check its licence
  passes, and prefer the platform. Removing one is always
  welcome.

## 10. CI/CD policy

- **Three parallel jobs, not one serial job and not many tiny
  ones.** GitHub bills per job rounded up to the minute. Quality
  (lint, check, licences — no browser needed), Test (unit +
  component, build, e2e — needs Chromium), and Docker (release
  image build, GHA layer cache `scope=app`) run side by side;
  the gate's wall clock is the slowest of the three.
- **Caches are saved by `main` only, by one job each.** The bun
  install cache and Playwright browsers are restored everywhere
  but saved only on `main`, so PRs cannot evict the shared cache
  from the quota — and only Test saves the bun cache: Quality is
  restore-only, because two jobs racing to save one key is a
  coin flip over whose cache survives. Cache keys hash
  `bun.lock`; a lockfile change is a new cache.
- **Every third-party action is pinned to a full commit SHA**
  (version in the trailing comment), and the repository requires
  SHA pinning. Dependabot keeps pins current. A tag can be moved
  under you; a SHA cannot. Never add a workflow step with a
  floating tag.
- Workflow permissions are read-only (`contents: read`) except
  the `release` job in `release.yml`, which needs
  `contents: write` (release) and `packages: write` (GHCR
  image); its `deploy-vercel` job is read-only again, and
  nothing else in the repository writes. `allowed_actions` is deliberately left
  unrestricted: SHA pinning is already enforced repository-wide,
  and an allowlist risks breaking setup actions for no added
  guarantee.
- Docs-only changes skip CI via `paths-ignore` (`*.md`,
  `LICENSE*`, issue/PR templates). If a change touches code and
  docs, CI runs; that is the safe direction to err.
- Jobs have timeouts and superseded runs are cancelled
  (`concurrency`); a hung job must fail, not bill.
- The repository's GitHub security features stay on: Dependabot
  alerts and security updates, secret scanning with push
  protection, CodeQL default setup, private vulnerability
  reporting. Turning one off is a decision to record here, not
  a drive-by settings change.
- `main` is protected against force-push and deletion only.
  Direct pushes to `main` are the maintainer's workflow; PRs and
  status checks are not required. Do not "harden" this into a
  PR-only flow without the maintainer deciding so.

## 11. Commits, changelog, releases

- **Conventional commits** (`feat`, `fix`, `docs`, `ci`, `build`,
  `chore`, …), enforced by the lefthook commit-msg hook. Small,
  reviewable, batched by logical change — not one giant commit,
  not a commit per file.
- **Every commit is authored as Ade M Ramdani
  <auricvex@gmail.com>**, never as an AI agent. Verify
  `git log` author before pushing. (Template users who are not
  the author: change this rule and the `author` field in
  `package.json` to your own identity — `scripts/rename.sh`
  deliberately does not rewrite identity.)
- **Changelog:** every user-facing change adds an entry under
  `Unreleased` in `CHANGELOG.md`, same commit, written for users
  (Added / Changed / Fixed / Security), not as a commit log.
- **Release:** bump `version` in `package.json`, rename the
  `Unreleased` section to `## [<version>] - <date>` and start a
  fresh one, then push a `v<version>` tag or dispatch
  `release.yml` with the version (dispatch is main-only; the
  workflow fails otherwise). The workflow verifies the version
  match, extracts the changelog section as release notes (a
  missing or empty section fails the release before anything is
  built or pushed — there is no generated-notes fallback), runs
  lint/check/licences/unit/build (e2e stays CI's job — it
  already ran on the released commit), pushes the release image
  to GHCR (`:v<version>` + `:latest`, reusing CI's layer-cache
  scope), creates the GitHub Release, and then deploys
  to Vercel production (`deploy-vercel` job, `needs: release`,
  `environment: production`, CLI pinned in the workflow, not a
  devDependency, post-deploy `/health` smoke check). Tag =
  release = deploy. The deploy is config-gated: no
  `VERCEL_TOKEN` secret / `VERCEL_ORG_ID` /
  `VERCEL_PROJECT_ID` variables → skip with a warning (the
  template has no Vercel project); some but not all → fail.
  Only the token is a secret; the IDs are identifiers and
  stay in variables, never secrets. The CLI reads the token
  from the `VERCEL_TOKEN` environment variable — never pass
  it as a `--token` argument (process list, echoed command
  lines). Never make the skip silent or the
  partial case pass. Consumers keep the Vercel project free
  of any Git auto-deploy link so the tag is the only trigger,
  pin the Vercel project's Node.js version to 22.x (matching
  the adapter's `nodejs22.x` runtime), and set
  `API_BASE_URL` in Vercel (production fail-fast). A failed
  post-deploy smoke check undoes nothing: the deployment is
  already live and the Release/GHCR image already published;
  recovery is a manual Vercel rollback or re-running the
  deploy job. Deployment Protection/SSO on the deployment
  URL makes `/health` answer 401 and fails the smoke check
  on a healthy deploy — consumers disable it for production
  or expect that failure. The first real (non-dry-run)
  release creates the `production` GitHub environment even
  when Vercel is unconfigured (job runs, skips with a
  warning); harmless, and `dry_run` creates nothing.
  `vercel.json` pins region `sin1`; consumers change it.
  `dry_run` verifies the version match, gate, build, and notes
  extraction and pushes/creates/deploys nothing — it skips
  Buildx, GHCR login, the image push, and the whole deploy
  job, so it proves neither the image build (CI's Docker job
  covers that) nor the deploy (unverified live in the
  template; first consumer release is its first real run). A
  pushed `v*` tag must point at a commit contained in `main`
  (the workflow checks ancestry and fails otherwise), same
  rule as main-only dispatch. No npm publish.
- **Docker** (`docker/app/`, one folder per deployable): dev
  target + compose for local development (bind mount, named
  volumes shadowing `node_modules`/`.svelte-kit`, stub data),
  release target is the production image — multi-stage,
  `ADAPTER=node`, non-root, `HEALTHCHECK` on `/health`. Base
  images are pinned by version tag (bun 1.4.5, node 22), not
  digest. The prod-deps stage installs with `--ignore-scripts`:
  adding a native production dependency (compiles or downloads
  a binary in `postinstall`) requires revisiting that stage, or
  the image ships a package that only fails at runtime. `/health` is liveness only and survives example-slice
  deletion; never make it depend on the backend.
- **Docs are part of the change.** README describes the template
  to its next user; CONTRIBUTING describes the workflow;
  this file describes the rules. A change that makes any of
  them wrong updates them in the same commit.
