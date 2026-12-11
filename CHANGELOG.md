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
