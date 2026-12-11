# Justfile for sveltekit-template — the single entry point for
# building, checking, linting, testing, and formatting.
#
# Policy notes (see AGENTS.md for the full rules):
# - Bun is the only package manager and script runner. CI pins bun
#   1.4.5; package.json requires >= 1.3.14. `just setup` checks the
#   local bun against the pin and warns (not fails) on drift, so a
#   newer bun is usable but never silently different from CI.
# - The gate is lint (prettier + eslint, warnings fatal), svelte-check,
#   dependency licences, unit + browser-component tests, build, and
#   Playwright e2e. `just ci` runs exactly what CI runs, in CI's two
#   job groupings; nothing is "done" until it is green.
# - Formatting is prettier with tabs (prettier.config.js). `just fmt`
#   writes, `just lint` verifies; eslint rules are never disabled to
#   make an error go away.
#
# Quick start: `just setup` once per machine, bare `just` lists
# recipes, `just ci` runs the full gate.

# Bun version CI pins; local drift is warned about, not hidden.
bun_pin := "1.4.5"

# Shorthand aliases for the hot recipes.
alias c := check
alias f := fmt
alias t := test
alias d := dev

# List every public recipe.
default:
    @just --list

# Setup

# One-time machine setup: verify bun, install deps, browser, hooks.
setup:
    #!/usr/bin/env bash
    set -eo pipefail

    echo "==> checking bun (CI pins {{bun_pin}}, package.json requires >= 1.3.14)"
    if ! command -v bun >/dev/null 2>&1; then
        echo "error: bun is required but not installed; see bun.sh for installers." >&2
        exit 1
    fi
    version="$(bun --version)"
    if [ "$version" != "{{bun_pin}}" ]; then
        echo "    warning: local bun $version differs from the CI pin {{bun_pin}};" >&2
        echo "    results may differ from CI. align with: bun upgrade --version {{bun_pin}}" >&2
    else
        echo "    bun $version OK"
    fi

    echo "==> installing dependencies (frozen lockfile)"
    bun install --frozen-lockfile

    echo "==> installing Playwright Chromium (unit browser mode + e2e)"
    bunx playwright install chromium

    echo "==> installing lefthook git hooks"
    bunx lefthook install

    echo
    echo "setup complete. try:"
    echo "    just        # list recipes"
    echo "    just dev    # dev server"
    echo "    just ci     # full verification gate"
    echo "    just info   # toolchain versions"

# Development

# Run the dev server (extra args pass through, e.g. --port 5174).
dev *args:
    bun run dev {{args}}

# Build for production (adapter-vercel output).
build:
    bun run build

# Preview the production build locally.
preview *args:
    bun run preview {{args}}

# Formatting and linting

# Apply prettier to the whole repository.
fmt:
    bun run format

# Alias kept for muscle memory from other ecosystems.
format: fmt

# Lint gate: prettier --check + eslint, warnings fatal.
lint:
    bun run lint

# Checking

# Type-check with svelte-check (strict).
check:
    bun run check

# Testing

# Unit + browser-component tests (Vitest server and client projects).
test-unit *args:
    bun run test:unit {{args}}

# End-to-end tests (Playwright; builds and previews the app).
e2e *args:
    bun run test:e2e {{args}}

# All tests: unit + component, then e2e.
test: test-unit e2e

# Supply chain

# Mirrors .github/workflows/audit.yml; see its header for why the
# dev-tree report does not fail the recipe.
# Audit dependencies: production hard gate, full tree reported.
audit:
    #!/usr/bin/env bash
    set -uo pipefail
    echo "==> production dependencies (hard gate, all severities)"
    bun audit --production
    status=$?
    echo
    echo "==> full tree, high+ (report only; Dependabot tracks fixes)"
    bun audit --audit-level=high || true
    exit $status

# Check dependency licences against the allowlist (unknown fails).
licenses:
    bun run licenses

# Aggregates

# Full verification gate: what CI runs (Quality job, then Test job).
ci: lint check licenses test-unit build e2e

# Auto-fix everything fixable: eslint --fix, then formatting last.
fix:
    bunx eslint . --fix
    bun run format

# Maintenance

# Remove build artifacts and test output (keeps node_modules).
clean:
    rm -rf .svelte-kit .vercel build test-results playwright-report

# Diagnostics

# Show toolchain versions against the pins.
info:
    @echo "just:       $(just --version)"
    @echo "bun:        $(bun --version) (CI pin {{bun_pin}})"
    @echo "node:       $(node --version 2>/dev/null || echo 'not installed (bun provides the runtime locally)')"
    @echo "sveltekit:  $(bun -e 'console.log(JSON.parse(await Bun.file("node_modules/@sveltejs/kit/package.json").text()).version)' 2>/dev/null || echo 'not installed (run: just setup)')"
    @echo "svelte:     $(bun -e 'console.log(JSON.parse(await Bun.file("node_modules/svelte/package.json").text()).version)' 2>/dev/null || echo 'not installed (run: just setup)')"
    @echo "playwright: $(bunx playwright --version 2>/dev/null || echo 'not installed (run: just setup)')"
