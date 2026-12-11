# sveltekit-template

[![CI](https://github.com/auricvex/sveltekit-template/actions/workflows/ci.yml/badge.svg)](https://github.com/auricvex/sveltekit-template/actions/workflows/ci.yml)

An opinionated SvelteKit dashboard template: a sidebar shell, a typed
server-side API boundary, one deletable example feature, and a strict
verification gate — so a new dashboard starts from working conventions
instead of a blank scaffold. No database and no auth are included;
bring your own backend and identity, the template stays frontend-only.

## Stack

- SvelteKit 3 + Svelte 5 (runes mode); adapter selected by
  `ADAPTER` in `vite.config.ts`: `vercel` by default (`nodejs22.x`
  runtime pinned), `node` for the standalone Docker image
- Bun (pinned 1.4.5 in CI; `engines.bun >= 1.4.0`), TypeScript strict
- Tailwind CSS v4 + shadcn-svelte (style `lyra`, base color `neutral`,
  Phosphor icons), Plus Jakarta Sans + JetBrains Mono
- Dark mode via mode-watcher, toasts via svelte-sonner
- Observability via `@auricvex/spectro` (OpenTelemetry traces,
  logs, metrics over OTLP), console-only until an endpoint is
  configured; browser telemetry relay fail-closed by default
- Vitest (server unit + browser-component) and Playwright e2e
- ESLint + Prettier, warnings fatal; lefthook pre-commit hooks
- `just` as the single task entry point (see the justfile)
- Docker: dev compose stack and a non-root release image
  (`docker/app/`), built in CI and pushed to GHCR on release;
  releases also deploy to Vercel production when configured
- CI in three parallel jobs (Quality, Test, Docker) with
  main-only caches, SHA-pinned actions, a weekly dependency
  audit, and a licence allowlist gate over the whole tree

## Getting started

Use this template on GitHub (**Use this template → Create a new
repository**), clone your new repo, then rename and verify:

```bash
scripts/rename.sh my-dashboard            # add your GitHub owner as a
                                          # second argument if it differs:
                                          # scripts/rename.sh my-dashboard my-github-user
just setup     # bun version check, install, Playwright Chromium, hooks
just dev
```

The rename script derives the current name from `package.json`, so
it can be re-run later. It does not rewrite identity: the `author`
field in `package.json`, the commit-author rule in `AGENTS.md`, the
contact email in `CODE_OF_CONDUCT.md` and `SECURITY.md`, and the
copyright holder in `LICENSE-MIT` / `LICENSE-APACHE` name the
template author — edit those to your own name and email if you are
not them.

Clear the seeded entries under `Unreleased` in `CHANGELOG.md` — they
describe the template, not your project.

## Commands

`just` is the single entry point (bare `just` lists every recipe);
recipes wrap the `bun run` scripts so local and CI cannot drift.

```bash
just setup     # once per machine: bun check, install, browser, hooks
just dev       # vite dev server
just lint      # prettier --check + eslint, warnings fatal
just check     # svelte-kit sync + svelte-check, strict
just licenses  # dependency licence allowlist (unknown fails)
just test-unit # vitest run (server + browser-component projects)
just build     # vite build
just e2e       # playwright test (builds + previews the app)
just audit     # bun audit: production + full-tree high+ gates
just fmt       # prettier --write
just ci        # the full gate, in CI's job groupings
just docker-build # release image (adapter-node)
just docker-run   # run it on :3000 with stub data
just compose-dev  # dev stack in a container on :5173
just preview      # preview the production build locally
just test         # test-unit, then e2e
just fix          # eslint --fix, then formatting last
just clean        # remove build artifacts and test output
just info         # toolchain versions against the pins
```

The definition of done is the full gate, green: `just ci`. CI runs
the same gate on every push to `main` and every pull request, in
three parallel jobs — Quality (lint, check, licences; no browser),
Test (unit + component, build, e2e), and Docker (release image) —
with bun and Playwright caches saved by `main` only, every action
pinned to a commit SHA, and docs-only changes skipped. A weekly
audit workflow hard-gates `bun audit` on production dependencies
(all severities) and the full tree at high+ — currently clean
with no exceptions (a scoped override forces the dev-only
adapter-vercel chain onto tar 8; see AGENTS.md §9);
Dependabot groups minor+patch updates weekly. See AGENTS.md §9–10
for the dependency and CI/CD policy.

## Layout

| Path                            | Role                                                            |
| ------------------------------- | --------------------------------------------------------------- |
| `src/routes/`                   | Pages. `/` overview, `/items` the example feature               |
| `src/lib/components/shell/`     | Sidebar, top bar with breadcrumb, theme toggle, nav model       |
| `src/lib/components/ui/`        | Vendored shadcn-svelte components (CLI-owned, do not hand-edit) |
| `src/lib/server/api/`           | Typed API client + services — the backend boundary              |
| `src/lib/items/`                | Example-slice types, logic, and table component                 |
| `src/env.ts`                    | Environment variable definitions and validation                 |
| `src/hooks.server.ts`           | spectro handle (first), startup check, security headers         |
| `src/instrumentation.server.ts` | spectro server `init()`; relay auth choice lives here           |
| `src/hooks.client.ts`           | spectro browser `init()` + client `handleError`                 |
| `tests/`                        | Playwright e2e specs                                            |
| `src/routes/health/`            | Liveness endpoint for container healthchecks (keep it)          |
| `docker/app/`                   | Dockerfile (dev + release targets) and dev compose stack        |

## The API boundary

Pages never call `fetch` directly. A service in `src/lib/server/api/`
owns its endpoints and validates what the backend returns; the shared
client owns the base URL, timeout, and structured `ApiError` shape.
Set `API_BASE_URL` (see `.env.example`) to point at a real backend —
it is read server-side only and validated at startup in `src/env.ts`
(https required in production except localhost; credentials in the
URL are rejected; error messages never echo the value).

Stub data is explicit opt-in, never a silent fallback. Set
`API_STUB=true` to serve the in-repo example data; the UI banners
stub mode whenever it is active. In development, configuring
neither defaults to stub mode with a loud server warning, so the
template runs out of the box. In production, configuring neither
fails startup — a real deployment must choose a backend or
explicitly opt in to the stub. Configuring both is an error.

Backend error text is never reflected to users: `ApiError` messages
are generic, and the backend's own message is kept in
`ApiError.detail` and logged server-side only.

## Removing the example feature

The items slice is deletable in one commit:

1. Delete `src/routes/items/`, `src/lib/items/`,
   `src/lib/server/api/items.ts`, `src/lib/server/api/items.spec.ts`,
   and `src/lib/server/api/stub.ts`.
2. Remove the items service from `src/lib/server/api/index.ts` and the
   Items entry from `src/lib/components/shell/nav.ts` (plus its icon in
   `app-sidebar.svelte` and the items crumbs in `top-bar.svelte`).
3. Remove the stub machinery if your app has a real backend from day
   one: `API_STUB` from `src/env.ts` and `.env.example`, the stub
   branch of `resolveApiMode` in `src/lib/server/api/config.ts`, and
   the stub banner in `src/routes/+layout.svelte` (with
   `src/routes/+layout.server.ts` if nothing else needs it). Keep the
   production fail-fast: an unconfigured backend should not boot.
4. Replace the overview page's items summary with your own content,
   and update `tests/app.e2e.ts` (including the stub-banner test).

Keep `src/lib/server/api/client.ts` and `src/env.ts` — they are the
boundary your real features build on. Keep `src/routes/health/`
too: the Docker healthcheck probes it, and it is deliberately
independent of the example feature and the backend.

## Adding components

```bash
bunx shadcn-svelte add <component>
```

One known trap: the shadcn registry pins `tailwind-variants` to
`^3.3.0` and silently downgrades the `^4.1.0` this template uses.
After any CLI run, check `package.json`, restore `^4.1.0`, reinstall,
and re-run the gate instead of accepting the registry pin.

## Security headers

Every application response carries baseline headers from
`src/hooks.server.ts`
(`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`,
`Permissions-Policy`), and SvelteKit emits a Content-Security-Policy
configured in `vite.config.ts` (`default-src 'self'`, nonces/hashes
for generated inline code; `style-src` keeps `'unsafe-inline'`
because components set inline style attributes). Loosen directives
there, deliberately, when the app embeds third-party content.

## Docker

One folder per deployable under `docker/`, mirroring the layout of
the maintainer's other templates:

```bash
just compose-dev   # dev server in a container, bind-mounted, :5173
just docker-run    # release image on :3000, stub data
```

`docker/app/Dockerfile` has two targets. **dev** is the bun
toolchain plus dependencies; compose bind-mounts the repository
and shadows `node_modules`/`.svelte-kit` with named volumes, so
host and container artifacts never mix. **release** is a
multi-stage build (dependencies layer → `ADAPTER=node` build →
non-root Node runtime with only `build/`, `package.json`, and
production `node_modules`) with a `HEALTHCHECK` probing `/health`.
The runtime is `node:22-bookworm-slim` (glibc, matching the bun
build image so native modules load unchanged), which makes the
image ~360 MB — mostly the base image. Alpine/musl would shrink
it but risks native-module incompatibility; that trade is
deliberate, revisit it only with a reason.
Base images are pinned by version tag (bun 1.4.5, node 22), not
digest, so security updates are a deliberate pin bump. One trap:
the release image's production-dependencies stage installs with
`--ignore-scripts`, so lifecycle scripts never run there. Adding
a native production dependency (one that compiles or downloads a
binary in `postinstall`) requires revisiting that stage, or the
image will ship a broken package that only fails at runtime.

The release image needs `API_BASE_URL` at runtime — or
`API_STUB=true` for the example stub — and refuses to start with
neither. CI builds the image on every code change; releases push
it to `ghcr.io/<owner>/<repo>:v<version>` and `:latest`. After
renaming the project, the image name follows the repository
automatically, and `scripts/rename.sh` rewrites the local tags in
the justfile recipes and the compose project name with everything
else.

## Releasing

Bump `version` in `package.json`, rename the `Unreleased` section
in `CHANGELOG.md` to the version, then push a `v<version>` tag or
dispatch the Release workflow with that version (dispatch is
main-only). Tag = release = deploy: it verifies the version
match, extracts the changelog section as release notes (a
missing or empty section fails the release before anything is
built or pushed — rename `Unreleased` first), runs the gate
(lint, check, licences, unit tests, build — e2e already ran in
CI on the released commit), pushes the release image to GHCR,
creates a GitHub Release with those notes, and deploys to
Vercel production,
smoke-checking the deployment's `/health` afterwards. A pushed
tag must point at a commit contained in `main`, or the release
fails. `dry_run` verifies the version, gate, build, and notes
extraction and skips the image push, release creation, and the
deploy job entirely; it does not prove the image builds or the
deploy works. No npm publish.

The Vercel deploy runs only when configured. With none of the
configuration set it skips with a warning (the template itself
has no Vercel project, so its releases stay green); with only
some set it fails — partial configuration is a mistake, not an
opt-out.
To enable it in your project:

1. Create the Vercel project (framework preset SvelteKit;
   install command `bun install --frozen-lockfile`, build
   command `bun run build`, Node.js version 22.x, matching
   the adapter's pinned `nodejs22.x` function runtime).
   `vercel.json` pins the function region to `sin1` — change
   it to yours.
2. Set the runtime environment variables in Vercel, above all
   `API_BASE_URL` (or `API_STUB=true`): production startup
   fails fast with neither, by design.
3. Do not connect the Git repository in Vercel (or disconnect
   it: Project → Settings → Git → Disconnect), so pushes
   never deploy and the tag is the only deploy trigger.
4. Configure the deploy job, repository-level or scoped to
   the `production` GitHub environment (which the job uses;
   add protection rules there if you want an approval gate):
   one secret, `VERCEL_TOKEN` (a Vercel access token, scoped
   to your team, with an expiry you rotate), and two
   variables, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. The
   IDs are plain identifiers from the project's
   `.vercel/project.json` after `vercel link` (or the Vercel
   dashboard), not credentials, so they live in variables —
   visible and debuggable — not secrets.

The deploy job uses the official Vercel CLI pinned in the
workflow (`pull` → `build --prod` → `deploy --prebuilt --prod`),
puts the deployment URL in the job summary, and fails if
`/health` does not answer ok. A failed smoke check does not
undo anything: by then the deployment is already live and the
GitHub Release and GHCR image are already published, so
recovery is manual — roll back in Vercel, or fix the cause
and re-run the deploy job. One false-alarm cause: Vercel
Deployment Protection (SSO) on the deployment URL makes
`/health` answer 401 to the unauthenticated probe, failing
the smoke check on a healthy deploy — disable protection
for production, or expect that failure. Note the live deploy
path is unverified in the template itself — it has no Vercel
project or configuration; your first tagged release is its
first real run. That first real (non-dry-run) release also
creates the `production` GitHub environment even if Vercel
is unconfigured (the deploy job runs and skips with a
warning); that is harmless, and `dry_run` creates nothing.

## Observability

`@auricvex/spectro` collects traces, logs, and metrics over
OTLP/HTTP, server and browser, with redaction before export. The
wiring is three files plus native tracing in `vite.config.ts`
(`tracing: { server: true }`, which spectro's providers serve —
it never duplicates SvelteKit's own spans):

- `src/instrumentation.server.ts` — server `init()`. Endpoint and
  credentials come from the server environment only (below),
  never from code.
- `src/hooks.server.ts` — spectro's `handle` runs first in
  `sequence(spectroHandle, appHandle)`, so relay interception and
  request timing wrap the application chain; its `handleError`
  records failures and returns a generic message plus an
  `errorId` (declared on `App.Error`) users can quote. Relay
  requests bypass the application handle — including its security
  headers — and are answered by spectro itself.
- `src/hooks.client.ts` — browser `init()` (navigation, Web
  Vitals, errors, fetch spans) posting to the same-origin relay
  at `/__spectro` by default, so the existing CSP
  `connect-src 'self'` already covers it; no directive was
  loosened. The root layout also wires `spectroNavigation` so
  navigation events carry exact route patterns (`/items/[id]`)
  instead of normalized paths. The browser configuration has no
  credential fields at all: upstream credentials exist only in
  the server environment.

**Off by default, honestly.** With no endpoint configured,
spectro exports nothing, never defaults to a localhost
collector, and logs exactly one line at startup:
`spectro: no OTLP endpoint configured — telemetry is
console-only and is NOT being exported`. To export, set in the
server environment (see `.env.example`):

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=https://otel.example.com  # base URL; /v1/* appended
OTEL_EXPORTER_OTLP_HEADERS=x-api-key=<your-key>       # SECRET, server only
OTEL_SERVICE_NAME=my-service                          # optional override
```

`OTEL_EXPORTER_OTLP_HEADERS` is a secret: server environment
only, never client code or a public env var. These variables
are read and validated by spectro at startup (a malformed
endpoint fails startup, naming the field) and are deliberately
not declared in `src/env.ts` — one owner for the `OTEL_*`
surface, no second definition to drift. The service name
defaults to the project name in both
`src/instrumentation.server.ts` and `src/hooks.client.ts`, so
`scripts/rename.sh` carries it; explicit config wins over
`OTEL_*` in spectro, so the server file reads
`OTEL_SERVICE_NAME` itself as the override. The browser cannot
read server environment: if you set `OTEL_SERVICE_NAME` to
something other than the placeholder, update the client literal
to match, or browser and server telemetry report different
services.

**The browser relay is fail-closed as shipped.** Neither
`relayAuth` nor `allowAnonymousRelay` is set in
`src/instrumentation.server.ts`, so until you choose, browser
telemetry is rejected and dropped (server telemetry is
unaffected). Exactly how that shows up: with no endpoint,
relay requests answer `503` (`relay_unavailable`) and spectro
warns once on stderr that the relay has nowhere to forward;
with an endpoint but no auth choice, spectro warns once on
stderr when the relay handler is first created (first relay
request) that the relay is fail-closed, and relay requests
answer `403` (`relay_auth_not_configured`). Rejections are also
counted in spectro diagnostics (`relayRequests` /
`relayRejected`), which the template does not expose on an
endpoint — the stderr warning and the relay status are the
operator-visible signal. Choosing:

- **App with sessions:** set `relayAuth` in
  `src/instrumentation.server.ts` validating your session
  properly (signature, expiry, revocation) and returning
  `false` to reject or `{ subjectId }` with an opaque user ID
  to accept. That callback is application code you write — this
  template has no auth to call, so only the example shape is
  documented there, not running code. `relayAuth` is the only
  auth point for relay traffic: relay requests bypass
  application hooks, so no session hook has run before it, and
  spectro never derives identity from cookies itself.
- **Public site with no sessions:** opt in with the one line
  `allowAnonymousRelay: true`. Anyone who can reach the site
  can then submit browser telemetry; rate limits, validation,
  redaction, and canonicalization bound abuse but do not
  prevent forged telemetry or upstream cost. Read spectro's
  relay-security documentation (in the
  [spectro-js repository](https://github.com/auricvex/spectro-js),
  `docs/relay-security.md`) before enabling it.

Set exactly one of the two: if both are set, `relayAuth` wins
and anonymous mode is ignored. One deployment trap either way:
the relay requires the request `Origin` to match the origin
SvelteKit sees for the request, so adapter-node deployments
must set `ORIGIN` to the public origin (or configure the
protocol/host headers correctly behind a proxy) — adapter-node
otherwise assumes `https`, and relay requests then fail with
`403` (`origin_rejected`) even after an auth choice is made.

**Honest limits.** spectro 0.1.0 is verified upstream with
SvelteKit 3.5.2 + `adapter-node`; **Vercel/serverless behaviour
is unverified upstream and in this template** (which has no
Vercel project) — flush-on-shutdown and signal assumptions may
differ there, so verify telemetry actually arrives from your
own Vercel deployment before relying on it, and set the
`OTEL_*` variables in Vercel's server environment if you do.
The Docker/adapter-node path is the verified shape. See
[docs/observability.md](docs/observability.md) for the short
version and pointers.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and
[AGENTS.md](AGENTS.md) for the binding rules; please read the
[Code of Conduct](CODE_OF_CONDUCT.md) before contributing. Notable
changes are recorded in [CHANGELOG.md](CHANGELOG.md).

## Security

See [SECURITY.md](SECURITY.md). Do not open a public issue for a
vulnerability; use private vulnerability reporting or email.

## License

Licensed under either of [MIT](LICENSE-MIT) or
[Apache-2.0](LICENSE-APACHE), at your option.
