# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!--
How to use this file:
- Every user-facing change adds an entry under "Unreleased", in the same
  commit/PR as the change. Use the categories Added, Changed, Deprecated,
  Removed, Fixed, and Security. Write for users, not as a commit log.
- At release time, rename "Unreleased" to the version being released
  (e.g. "## [0.2.0] - 2026-12-11"), then start a fresh empty
  "Unreleased" section above it.
- If you created your project from this template, delete the seeded
  Unreleased entries below first — they describe the template, not
  your project.
-->

## [Unreleased]

### Added

- Initial template: SvelteKit 3 + Svelte 5 dashboard shell (sidebar,
  breadcrumb top bar, theme toggle, toasts) on Bun, Tailwind CSS v4,
  and shadcn-svelte, deployed via the Vercel adapter.
- Typed server-side API client with structured errors and an
  env-validated `API_BASE_URL`, plus a deletable example items feature
  (streamed list, validated create form, detail page) that runs on
  in-repo stub data when no backend is configured.
- Verification gate in CI and locally: Prettier + ESLint, svelte-check,
  Vitest unit and browser-component tests, build, and Playwright e2e.
- `scripts/rename.sh` to rename the template to a new project, and
  Dependabot updates for the `bun` and `github-actions` ecosystems.

### Security

- Stub data is explicit opt-in (`API_STUB=true`) and bannered in the
  UI; production refuses to start when neither `API_BASE_URL` nor
  `API_STUB=true` is configured, instead of silently serving example
  data. Plain-http `API_BASE_URL` is rejected in production except
  for localhost, credentials in the URL are rejected, and env
  validation errors never echo the configured value.
- Backend error messages are no longer reflected to users: API
  errors surface a generic message, with backend detail kept in
  server-side logs only.
- Baseline security headers on every response and a
  Content-Security-Policy (`default-src 'self'`) via SvelteKit.

### Changed

- `scripts/rename.sh` derives the current name from `package.json`
  (re-runnable) and accepts an optional GitHub owner argument.
- Dependabot no longer proposes TypeScript major updates; those are
  taken deliberately once the toolchain supports them.
