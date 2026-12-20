# Deploying WatchTime (host-agnostic)

Nothing here assumes a particular hosting company. The website and the API are
two container images; the database is any PostgreSQL 16 server. When you pick a
host, you run those two images there and give them the settings below.

## What is in the repository

| File | What it is |
|---|---|
| `Dockerfile` | API server image. Target `api` (default) is the server; target `db-push` is a one-off job that creates/updates the database tables. |
| `Dockerfile.web` | Website image: the built site served by nginx, which also forwards `/api/*` to the API. |
| `deploy/nginx.conf.template` | nginx settings for the website image (SPA fallback, `/api` proxy, basic security headers). |
| `docker-compose.yml` | The whole stack (database + API + website) on one machine with Docker. Good for local testing or a single small server. |
| `.env.example` | Every setting, with comments. Copy to `.env` locally. **Never commit `.env`.** |

Not yet verified: the Docker images could not be built in the environment where
this was prepared (no Docker daemon). The same install/build commands the
Dockerfiles run were executed by hand in a clean copy and succeeded. Do one
`docker compose up --build` before relying on them.

## Settings (environment variables)

### API server (set at runtime; keep secrets in the host's secret store)

| Name | Required | Secret | Meaning |
|---|---|---|---|
| `NODE_ENV` | yes | no | Must be `production`. In any other mode (especially `development`) a built-in demo login (`demo@watchtime.local`) is enabled. The image sets this for you; do not override it. |
| `PORT` | yes | no | Port the API listens on (image default `8080`). |
| `DATABASE_URL` | yes | **yes** | PostgreSQL connection string. |
| `CLERK_PUBLISHABLE_KEY` | yes | no | From your Clerk production instance. |
| `CLERK_SECRET_KEY` | yes | **yes** | From your Clerk production instance. |
| `TRUST_PROXY_HOPS` | no (default 1) | no | How many reverse proxies sit between the internet and the API. Rate limits depend on it. 1 = a platform load balancer only; 2 = load balancer + the nginx website container. |
| `CORS_ALLOWED_ORIGINS` | no | no | Comma-separated website origins allowed to call the API from a browser (e.g. `https://example.com`). Leave empty when the website and `/api` are on the same domain. The mobile apps do not need it. |
| `APP_HOST`, `CUSTOM_DOMAIN` | only for the Clerk proxy | no | Public hostname(s), comma-separated. Only used if you route Clerk through your own domain (`VITE_CLERK_PROXY_URL`). |
| `LOG_LEVEL` | no | no | `info` by default. |
| `DOES_THE_DOG_DIE_API_KEY`, `DOES_THE_DOG_DIE_API_TIER`, `DOES_THE_DOG_DIE_COMMERCIAL_USE` | no | key is **yes** | Optional integration. Leave unset to disable. Only set `COMMERCIAL_USE=true` if your licence tier allows it. |
| `SESSION_SECRET` | development only | yes | Signs the demo login. Not needed (and unused) in production. |

### Website (set at build time; these are public by design)

| Name | Meaning |
|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key. Passed as a Docker build argument. |
| `VITE_CLERK_PROXY_URL` | Optional Clerk proxy URL. |
| `BASE_PATH` | Where the site is mounted (default `/`). |
| `API_UPSTREAM` (runtime, `Dockerfile.web`) | Where nginx forwards `/api` (default `http://api:8080`). |

### Mobile apps (build time, public)

`EXPO_PUBLIC_DOMAIN` (API host, no `https://`), `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`,
optional `EXPO_PUBLIC_CLERK_PROXY_URL`, optional `EXPO_PUBLIC_WEB_URL` (website
base URL used for the in-app Privacy/Terms/Support links; defaults to
`https://$EXPO_PUBLIC_DOMAIN`, so set it if the website is on a different host).

No key, token or password is stored in the code. If one is ever committed by
mistake, treat it as leaked and rotate it.

## First deployment, in order

1. Provision a PostgreSQL 16 database; note its connection string.
2. Create the Clerk **production** instance (needs your domain) and copy its two keys.
3. Create the tables once: run the `db-push` image/target with `DATABASE_URL` set
   (`docker compose run --rm db-push`, or `pnpm --filter @workspace/db run push`).
   Repeat after any release that changes the database schema.
4. Start the API and the website with the settings above. Check
   `https://YOUR-DOMAIN/api/healthz` returns `{"status":"ok"}`.
5. **Before sharing the address with anyone, sign up yourself first.** The first
   account ever created automatically becomes the only administrator.
6. Load the catalog (admin console, or `pnpm --filter @workspace/api-server exec tsx src/seed-real.ts`
   with `DATABASE_URL` set; see `CLAUDE.md`).

## Things to know

- **Single instance for now.** The API runs a weekly catalog refresh inside the
  server process. It coordinates through the database, but until it is tested on
  several instances, run one.
- **TLS (https)** is expected to be terminated by the host or its load balancer.
  The containers speak plain HTTP.
- **Content-Security-Policy** is intentionally not set yet; add it once the final
  host is known and sign-in has been tested end to end (Clerk loads scripts and
  frames from its own domains).
- **Backups** are the database host's job. Turn them on and do one test restore
  before launch.
- Artwork is not part of the website image. TV posters load from TVmaze's image
  servers; films have no poster until a movie artwork source is chosen.
- The catalog sync needs outbound access to `api.tvmaze.com` and `en.wikipedia.org`.
  On Node 22 run it with `NODE_USE_ENV_PROXY=1` behind an HTTP proxy.

## Decisions only you can make (hosting)

Where the containers run; which Postgres service; the domain and TLS; where
secrets are stored; backup policy; log retention. None of them block the code.
