# Contributing to sveltekit-template

Thanks for your interest in contributing! This document provides
guidelines and instructions for contributing. Please also read the
[Code of Conduct](CODE_OF_CONDUCT.md) and [AGENTS.md](AGENTS.md) —
the rules there bind humans and AI agents alike.

## Getting started

1. Fork the repository.
2. Clone your fork: `git clone https://github.com/<you>/sveltekit-template.git`
3. Create a branch: `git checkout -b my-change`
4. Make your changes.
5. Push and open a pull request against `main`, filling in the PR template.

## Development setup

```bash
just setup   # bun version check, install, Playwright Chromium, hooks
just dev     # vite dev server
```

The full verification gate — the same one CI runs — is:

```bash
just ci      # lint, check, licences, unit + component, build, e2e
```

Bare `just` lists every recipe. CI runs the gate in three parallel
jobs (Quality, Test, and Docker); a weekly workflow audits
dependencies (production is a hard gate at every severity, the
full tree at high+ with named, expiring exceptions, moderate
findings reported), and Dependabot groups minor+patch updates into
one weekly PR per ecosystem (`bun`, `github-actions`, `docker`).
Every GitHub Action is pinned to a full commit SHA — keep it that
way when editing workflows.

## Code guidelines

- **Respect the boundary** — pages never call `fetch` directly; a
  service in `src/lib/server/api/` owns each backend's endpoints and
  validates its responses. See `AGENTS.md`.
- **Keep files small** — at most 350 code lines per file (vendored
  `src/lib/components/ui/` exempt).
- **No `any`, non-null assertions, empty catches, or `console.log`**
  in `src`. ESLint enforces this; fix the code, not the rule.
- **Vendored components are CLI-owned** — add or update them with
  `bunx shadcn-svelte add <component>`, never by hand. Afterwards
  check `tailwind-variants` is still `^4.1.0` (see `AGENTS.md`).
- **Tests travel with the change** — server logic gets a Vitest spec,
  components a browser-component spec, user flows a Playwright e2e.
- **Changelog** — every user-facing change adds an entry under
  `Unreleased` in `CHANGELOG.md`, in the same commit.
- **Conventional commits** — enforced by the lefthook commit-msg hook.
- **Licences** — a new dependency must pass `just licenses`
  (allowlist in `scripts/check-licenses.mjs`); adding a licence to
  the allowlist needs a documented reason in the same commit.
- **Security problems** — never a public issue; use private
  vulnerability reporting (see [SECURITY.md](SECURITY.md)).

## License

Contributions are made under the same dual license as the project:
MIT or Apache-2.0, at the user's option.
