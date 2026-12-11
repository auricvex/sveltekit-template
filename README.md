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

## Getting started

Use this template on GitHub (**Use this template → Create a new
repository**), clone your new repo, then rename and verify:

```bash
scripts/rename.sh my-dashboard
bun install
bun run dev
```

Clear the seeded entries under `Unreleased` in `CHANGELOG.md` — they
describe the template, not your project.

## Commands

```bash
bun run dev        # vite dev
bun run lint       # prettier --check + eslint, warnings fatal
bun run check      # svelte-kit sync + svelte-check, strict
bun run test:unit  # vitest run (server + browser-component projects)
bun run build      # vite build
bun run test:e2e   # playwright test (builds + previews the app)
bun run test       # test:unit && test:e2e
bun run format     # prettier --write
```

The definition of done is the full gate, green:
`bun run lint && bun run check && bun run test:unit && bun run build && bun run test:e2e`.
CI runs the same gate on every push to `main` and every pull request.

## Layout

| Path                        | Role                                                            |
| --------------------------- | --------------------------------------------------------------- |
| `src/routes/`               | Pages. `/` overview, `/items` the example feature               |
| `src/lib/components/shell/` | Sidebar, top bar with breadcrumb, theme toggle, nav model       |
| `src/lib/components/ui/`    | Vendored shadcn-svelte components (CLI-owned, do not hand-edit) |
| `src/lib/server/api/`       | Typed API client + services — the backend boundary              |
| `src/lib/items/`            | Example-slice types, logic, and table component                 |
| `src/env.ts`                | Environment variable definitions and validation                 |
| `tests/`                    | Playwright e2e specs                                            |

## The API boundary

Pages never call `fetch` directly. A service in `src/lib/server/api/`
owns its endpoints and validates what the backend returns; the shared
client owns the base URL, timeout, and structured `ApiError` shape.
Set `API_BASE_URL` (see `.env.example`) to point at a real backend —
it is read server-side only and validated at startup in `src/env.ts`.

With `API_BASE_URL` unset, the example feature serves in-repo stub
data, so the template runs out of the box with no backend at all.

## Removing the example feature

The items slice is deletable in one commit:

1. Delete `src/routes/items/`, `src/lib/items/`,
   `src/lib/server/api/items.ts`, `src/lib/server/api/items.spec.ts`,
   and `src/lib/server/api/stub.ts`.
2. Remove the items service from `src/lib/server/api/index.ts` and the
   Items entry from `src/lib/components/shell/nav.ts` (plus its icon in
   `app-sidebar.svelte` and the items crumbs in `top-bar.svelte`).
3. Replace the overview page's items summary with your own content,
   and update `tests/app.e2e.ts`.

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

## Observability

See [docs/observability.md](docs/observability.md) for the planned
OpenTelemetry wiring. It is a recipe, not a dependency, until the
library it uses is published.

## License

Licensed under either of [MIT](LICENSE-MIT) or
[Apache-2.0](LICENSE-APACHE), at your option.
