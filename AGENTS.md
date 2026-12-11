# AGENTS.md

Binding rules for every AI agent — and human — writing code in this
project. Read this file before your first change and re-check it before
you declare work done. Everything here is enforced by the toolchain
where possible; the rest is enforced by review.

## Pinned stack

- SvelteKit 3 + Svelte 5 (runes mode), `@sveltejs/adapter-vercel`
  (`nodejs22.x`). Kit 3 no longer reads `svelte.config.js`: all Kit
  configuration lives in the `sveltekit()` call in `vite.config.ts`.
- Tailwind CSS v4 + shadcn-svelte (style `lyra`, base color `neutral`,
  icons phosphor). `src/lib/components/ui/` is vendored CLI output:
  never hand-edit it; add or update components with
  `bunx shadcn-svelte add <component>`.
- `tailwind-variants` stays on `^4.1.0`. The shadcn registry pins
  `^3.3.0` and silently downgrades it on CLI runs; if that happens,
  restore `^4.1.0`, reinstall, and re-run the gate instead of
  accepting the registry pin.
- Bun >= 1.3.14 (CI pins 1.4.5), Vitest (unit + browser-component) +
  Playwright e2e. Imports use the `#lib` alias from `package.json`.
- No database and no auth in this template, by decision. The backend
  boundary is the typed client in `src/lib/server/api/`; pages never
  call `fetch` directly.

## Commands

```bash
bun run lint       # prettier --check + eslint, warnings fatal
bun run check      # svelte-kit sync + svelte-check, strict
bun run test:unit  # vitest run (server + browser-component projects)
bun run build      # vite build
bun run test:e2e   # playwright test (builds + previews the app)
bun run test       # test:unit && test:e2e
bun run format     # prettier --write
```

## Definition of done

- `bun run lint && bun run check && bun run test:unit && bun run build && bun run test:e2e`
  all green before push. CI runs the same gate on every push to
  `main` and every pull request.
- Files stay ≤ 350 code lines (comments and blank lines excluded).
  Split larger files along idiomatic seams. Measure with:

  ```bash
  grep -rcvE '^[[:space:]]*(//|/?\*|<!--|-->|$)' \
    --include='*.ts' --include='*.js' --include='*.svelte' src | awk -F: '$2 > 350 {print}'
  ```

  Vendored `src/lib/components/ui/` is exempt; it is CLI-owned.

- Small, reviewable diffs. Conventional commits (enforced by the
  lefthook commit-msg hook).
- Every commit is authored as Ade M Ramdani <auricvex@gmail.com>,
  never as an AI agent. Verify `git log` author before pushing.
- No secrets in files, logs, or chat. No `.env` files committed
  (`.gitignore` covers `.env*` except `.env.example` / `.env.test`).
- No `any`, no non-null assertions, no empty catches, no `console.log`
  in `src`. ESLint enforces these; fix the code, never disable a rule
  to make an error go away.
- Every user-facing change adds a `CHANGELOG.md` entry under
  `Unreleased` in the same commit.
