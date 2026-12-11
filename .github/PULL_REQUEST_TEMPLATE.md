## Summary

<!-- Brief description of what this PR does. -->

## Changes

<!-- List the key changes. -->

-

## Motivation

<!-- Why is this change needed? Link to related issues if applicable. -->

Closes #

## Checklist

- [ ] `just ci` passes (lint, check, licences, unit + component, build, e2e)
- [ ] `just licenses` passes (dependency licences are allowlisted)
- [ ] No file exceeds 350 code lines (vendored `src/lib/components/ui/` exempt)
- [ ] Boundaries hold: routes stay thin, server-only code stays in
      `src/lib/server/` (never imported client-side), pages never call
      `fetch` directly — the API client in `src/lib/server/api/` owns it
- [ ] `src/lib/components/ui/` not hand-edited (shadcn-svelte CLI-owned);
      `tailwind-variants` still `^4.1.0` after any CLI run
- [ ] No `any`, non-null assertions, empty catches, or `console.log` in `src`
- [ ] Tests travel with the change (server logic: Vitest spec;
      components: browser-component spec; user flows: Playwright e2e)
- [ ] Documentation updated (if applicable)
- [ ] `CHANGELOG.md` entry added under `Unreleased` (user-facing changes)
- [ ] Breaking changes noted (if applicable)
