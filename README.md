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
- Bun (pinned 1.4.5 in CI; `engines.bun >= 1.3.14`), TypeScript strict
- Tailwind CSS v4 + shadcn-svelte (style `lyra`, base color `neutral`,
  Phosphor icons), Plus Jakarta Sans + JetBrains Mono
- Dark mode via mode-watcher, toasts via svelte-sonner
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
(all severities) and the full tree at high+, with named,
expiring exceptions for advisories blocked upstream;
Dependabot groups minor+patch updates weekly. See AGENTS.md §9–10
for the dependency and CI/CD policy.

## Layout

| Path                        | Role                                                            |
| --------------------------- | --------------------------------------------------------------- |
| `src/routes/`               | Pages. `/` overview, `/items` the example feature               |
| `src/lib/components/shell/` | Sidebar, top bar with breadcrumb, theme toggle, nav model       |
| `src/lib/components/ui/`    | Vendored shadcn-svelte components (CLI-owned, do not hand-edit) |
| `src/lib/server/api/`       | Typed API client + services — the backend boundary              |
| `src/lib/items/`            | Example-slice types, logic, and table component                 |
| `src/env.ts`                | Environment variable definitions and validation                 |
| `src/hooks.server.ts`       | Startup config check and baseline security headers              |
| `tests/`                    | Playwright e2e specs                                            |
| `src/routes/health/`        | Liveness endpoint for container healthchecks (keep it)          |
| `docker/app/`               | Dockerfile (dev + release targets) and dev compose stack        |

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

Every response carries baseline headers from `src/hooks.server.ts`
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

See [docs/observability.md](docs/observability.md) for the planned
OpenTelemetry wiring. It is a recipe, not a dependency, until the
library it uses is published.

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
