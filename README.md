# sveltekit-template

An opinionated SvelteKit dashboard template: a sidebar shell, a typed
server-side API boundary, one deletable example feature, and a strict
verification gate — so a new dashboard starts from working conventions
instead of a blank scaffold. No database and no auth are included;
bring your own backend and identity, the template stays frontend-only.

## Stack

- SvelteKit 3 + Svelte 5 (runes mode), `@sveltejs/adapter-vercel`
  (`nodejs22.x` runtime pinned in `vite.config.ts`)
- Bun (pinned 1.4.5 in CI; `engines.bun >= 1.3.14`), TypeScript strict
- Tailwind CSS v4 + shadcn-svelte (style `lyra`, base color `neutral`,
  Phosphor icons), Plus Jakarta Sans + JetBrains Mono
- Dark mode via mode-watcher, toasts via svelte-sonner
- Vitest (server unit + browser-component) and Playwright e2e
- ESLint + Prettier, warnings fatal; lefthook pre-commit hooks
- `just` as the single task entry point (see the justfile)
- CI in two parallel jobs (Quality, Test) with main-only caches,
  SHA-pinned actions, a weekly dependency audit, and a licence
  allowlist gate over the whole dependency tree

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
field in `package.json` and the commit-author rule in `AGENTS.md`
name the template author — edit those to your own name and email if
you are not them.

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
just audit     # bun audit: production gate + full-tree report
just fmt       # prettier --write
just ci        # the full gate, in CI's job groupings
```

The definition of done is the full gate, green: `just ci`. CI runs
the same gate on every push to `main` and every pull request, in
two parallel jobs — Quality (lint, check, licences; no browser)
and Test (unit + component, build, e2e) — with bun and Playwright
caches saved by `main` only, every action pinned to a commit SHA,
and docs-only changes skipped. A weekly audit workflow gates
production dependencies on `bun audit` and reports the full tree;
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
boundary your real features build on.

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

## Releasing

Bump `version` in `package.json`, rename the `Unreleased` section
in `CHANGELOG.md` to the version, then push a `v<version>` tag or
dispatch the Release workflow with that version. It verifies the
version match, runs unit tests and the build, and creates a GitHub
Release with the changelog section as notes (`dry_run` verifies
without creating anything). No npm publish and no deployment —
deploying the app built from this template is your project's own
pipeline.

## Observability

See [docs/observability.md](docs/observability.md) for the planned
OpenTelemetry wiring. It is a recipe, not a dependency, until the
library it uses is published.

## License

Licensed under either of [MIT](LICENSE-MIT) or
[Apache-2.0](LICENSE-APACHE), at your option.
