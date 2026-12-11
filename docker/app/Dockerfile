# syntax=docker/dockerfile:1

# Container image for the app.
#
# Two targets:
#   - dev:     bun toolchain + dependencies, used by dev.compose.yml.
#              No source is baked in — compose bind-mounts the
#              repository at /app and shadows node_modules with a
#              named volume (seeded from this image on first run).
#   - release: production image (the default target). Multi-stage:
#              dependencies in their own layer, adapter-node build,
#              then a non-root Node runtime carrying only build/,
#              package.json, and production node_modules.
#
# Template convention: one folder per deployable under docker/,
# named after the deployable. To add another, copy this folder to
# docker/<name>/ and adjust the build/run commands.
#
# The release image is a standalone Node server (ADAPTER=node),
# independent of the default Vercel deployment. It needs
# API_BASE_URL at runtime — or API_STUB=true to serve the example
# stub data — and refuses to start with neither, by design.

# Pins match CI (bun) and the Vercel runtime (node22.x). Base images
# are pinned by version tag, not digest: digests would freeze
# security updates out. Dependabot's docker ecosystem watches this
# file and opens PRs for base-image tag updates; ARG defaults are
# the pins it bumps, so keep versions in the ARGs, not inline.
ARG BUN_VERSION=1.4.5
ARG NODE_VERSION=22

# ── dev ──────────────────────────────────────────────────────────────────────

# Development toolchain. Dependencies are installed here so the
# compose node_modules volume seeds from the image; rebuild the
# image when bun.lock changes. Source comes from the bind mount.
FROM oven/bun:${BUN_VERSION} AS dev
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile
ENV API_STUB=true
# Vite dev server; keep in sync with dev.compose.yml.
EXPOSE 5173
CMD ["bun", "run", "dev", "--host", "0.0.0.0", "--port", "5173"]

# ── release ──────────────────────────────────────────────────────────────────

# Dependencies in their own layer, cached until the lockfile
# changes. The BuildKit cache mount keeps downloaded tarballs
# across builds even when the layer itself is invalidated.
FROM oven/bun:${BUN_VERSION} AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

FROM deps AS build
COPY . .
# adapter-node output in build/ (see ADAPTER in vite.config.ts).
ENV ADAPTER=node
RUN bun run build

# Production-only node_modules for the runtime: adapter-node
# externalises package.json "dependencies", so they must ship —
# devDependencies must not. Scripts are ignored: lefthook and
# svelte-kit sync have no business in a runtime image.
FROM oven/bun:${BUN_VERSION} AS prod-deps
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --production --frozen-lockfile --ignore-scripts

# Minimal runtime: bookworm glibc matches the bun build image; TLS
# root certificates for outgoing HTTPS to the backend API.
FROM node:${NODE_VERSION}-bookworm-slim AS release
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home app
WORKDIR /app
COPY --from=build /app/build ./build
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package.json ./
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
USER app
EXPOSE 3000
# No curl in the slim image; Node's fetch is the probe. /health is
# liveness only (src/routes/health) — it must not depend on the
# backend API, or a downstream blip restart-loops the container.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
ENTRYPOINT ["node", "build"]
