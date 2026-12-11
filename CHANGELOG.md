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

- Observability via `@auricvex/spectro` 0.1.0 (with the
  `@opentelemetry/api` peer): server `init()` in
  `src/instrumentation.server.ts`, spectro `handle`/`handleError`
  first in `sequence` in `src/hooks.server.ts`, browser `init()` +
  `handleError` in `src/hooks.client.ts`, SvelteKit native tracing
  enabled in `vite.config.ts`, `errorId` on `App.Error`, and
  `spectroNavigation` in the root layout for exact route patterns.
  Console-only by default — with no `OTEL_EXPORTER_OTLP_ENDPOINT`
  nothing is exported (one startup log line says so; no localhost
  default). Endpoint, secret headers
  (`OTEL_EXPORTER_OTLP_HEADERS`, server environment only), and the
  `OTEL_SERVICE_NAME` override are documented in `.env.example`
  and README "Observability"; `OTEL_*` is spectro's surface and
  is deliberately not declared in `src/env.ts`. Vercel/serverless
  behaviour is unverified upstream and in the template;
  adapter-node is the verified shape.

- Vercel production deploy on release: tag = release = deploy.
  The release workflow's `deploy-vercel` job runs the pinned
  official Vercel CLI (`pull` → `build --prod` → `deploy
--prebuilt --prod`, then a `/health` smoke check) when
  `VERCEL_TOKEN` secret and `VERCEL_ORG_ID` /
  `VERCEL_PROJECT_ID` variables are configured; with none
  set it skips with a
  warning, with only some set it fails. `dry_run` skips the
  job entirely. `vercel.json` pins the function region to
  `sin1`. The live deploy path is unverified in the template
  (no Vercel project/configuration); see README "Releasing" for
  consumer setup.

- Docker integration: `docker/app/Dockerfile` with dev and
  release targets (multi-stage, non-root Node runtime,
  `HEALTHCHECK` on the new `/health` liveness endpoint),
  `docker/app/dev.compose.yml` dev stack, root `.dockerignore`,
  a Docker CI job with GHA layer caching, and GHCR image push
  (`:v<version>` + `:latest`) in the release workflow. The
  adapter is selected by `ADAPTER` (`vercel` default, `node`
  for the image); `just docker-build` / `docker-run` /
  `compose-dev` recipes included.

- `justfile` as the single task entry point (`just setup`,
  `just ci`, `just audit`, …), issue and pull-request templates,
  and `.editorconfig` matching the prettier configuration.
- Weekly dependency audit workflow and a dependency licence
  allowlist gate (`scripts/check-licenses.mjs`, `just licenses`)
  covering production and dev dependencies; unknown licences fail.
- Release workflow: version-verified GitHub Releases with notes
  extracted from this changelog, with a `dry_run` mode. No npm
  publish, no deployment.
- Expanded `AGENTS.md`: architecture boundaries, pinned stack,
  testing layers, security, dependency, CI/CD, and release policy.

- Initial template: SvelteKit 3 + Svelte 5 dashboard shell (sidebar,
  breadcrumb top bar, theme toggle, toasts) on Bun, Tailwind CSS v4,
  and shadcn-svelte, deployed via the Vercel adapter.
- Typed server-side API client with structured errors and an
  env-validated `API_BASE_URL`, plus a deletable example items feature
  (streamed list, validated create form, detail page) that runs on
  in-repo stub data only when `API_STUB=true` explicitly opts in.
- Verification gate in CI and locally: Prettier + ESLint, svelte-check,
  Vitest unit and browser-component tests, build, and Playwright e2e.
- `scripts/rename.sh` to rename the template to a new project, and
  Dependabot updates for the `bun` and `github-actions` ecosystems.

### Security

- Browser-telemetry relay is fail-closed as shipped: neither
  `relayAuth` nor `allowAnonymousRelay` is set, so browser
  telemetry is rejected (`503` with no endpoint, `403`
  `relay_auth_not_configured` with one; warn-once on stderr) until
  the consuming app deliberately chooses session-validating
  `relayAuth` or, for a public site with no sessions,
  `allowAnonymousRelay: true`. No fake auth ships in the template.
  CSP was not loosened: the browser posts to the same-origin
  relay under the existing `connect-src 'self'`.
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
- Repository security features: private vulnerability reporting,
  SHA-pinned actions required, fork PR approval for all external
  contributors, and `main` protected against force-push and
  deletion (direct pushes still allowed). Secret-scanning validity
  checks and non-provider patterns require an organisation plan
  with Secret Protection and stay off on a user-owned repository.

### Changed

- Weekly audit is now a hard gate on the full tree at high+
  severity, not report-only, with 21 named per-advisory
  exceptions for node-tar (dev-only adapter-vercel chain, fix
  blocked upstream; revisit by 2027-01-15). Production
  dependencies remain gated at all severities; moderate
  full-tree findings are reported.
- Release workflow: dispatch is main-only, the gate now includes
  lint, check, and licences, and releases push the container
  image to GHCR. CI's Quality job no longer races Test to save
  the shared bun cache (restore-only; Test saves).

- CI redesigned for speed and quota: two parallel jobs (Quality:
  lint, check, licences, no browser; Test: unit + component,
  build, e2e) instead of one serial job, bun and Playwright caches
  saved by `main` only, docs-only changes skipped, job timeouts,
  and every action pinned to a full commit SHA. Dependabot now
  groups minor+patch updates and prefixes commits (`deps`/`ci`).
- `scripts/rename.sh` derives the current name from `package.json`
  (re-runnable) and accepts an optional GitHub owner argument.
- Dependabot no longer proposes TypeScript major updates; those are
  taken deliberately once the toolchain supports them.

### Fixed

- Vercel deploy hardening from review: the CLI token is read
  from the `VERCEL_TOKEN` environment variable instead of
  `--token` arguments (visible in process lists and echoed
  command lines); smoke-check failure semantics, Deployment
  Protection 401 caveat, Vercel Node.js 22.x pin, and
  first-release `production` environment creation documented.
- Review follow-ups: dev compose port binds to localhost only,
  `/health` answers `Cache-Control: no-store`, release workflow
  rejects tags not contained in `main` and documents exactly what
  `dry_run` skips, `--ignore-scripts` native-dependency trap and
  the glibc image-size trade documented, and Dependabot now
  watches the Docker base images.
