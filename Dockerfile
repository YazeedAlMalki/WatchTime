# syntax=docker/dockerfile:1
#
# WatchTime API server (Express). Host-agnostic: runs on any container platform.
#
#   docker build -t watchtime-api .                     # the API image (default target)
#   docker build --target db-push -t watchtime-db .     # one-off schema job image
#
# Runtime configuration is environment variables only; see docs/DEPLOYMENT.md
# and .env.example. No keys are baked into the image.

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-slim AS base
RUN npm install -g pnpm@10.28.0
WORKDIR /app

# ---- install workspace dependencies for the API only -----------------------
FROM base AS deps
COPY . .
RUN pnpm install --frozen-lockfile --filter "@workspace/api-server..."

# ---- bundle the API ---------------------------------------------------------
FROM deps AS build
RUN pnpm --filter @workspace/api-server run build

# ---- one-off job: apply the database schema --------------------------------
# Run once per release against the production DATABASE_URL:
#   docker run --rm -e DATABASE_URL=... watchtime-db
FROM base AS db-push
COPY . .
RUN pnpm install --frozen-lockfile --filter "@workspace/db..."
CMD ["pnpm", "--filter", "@workspace/db", "run", "push"]

# ---- runtime image (default target) ----------------------------------------
# The esbuild bundle needs no node_modules at runtime.
FROM node:${NODE_VERSION}-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/artifacts/api-server/dist ./dist
USER node
EXPOSE 8080
ENV PORT=8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--enable-source-maps", "dist/index.mjs"]
