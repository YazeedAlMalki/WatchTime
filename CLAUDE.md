# WatchTime — working notes for Claude

A TV Time-style tracker for movies, TV, anime and documentaries. Its differentiator is a **Content Safety** section on title pages: source-attributed data (Common Sense Media, Kids-In-Mind, Does the Dog Die?, CringeMDb, community contributions) with episode → season → series fallback and explicit `provider_unavailable` states. **Safety data is never fabricated.**

"WatchTime" is a working name. Never hard-code it in UI or code: import `APP_NAME` from `@workspace/app-config` (see `docs/RENAMING.md`). In the mood-discovery translation files use the `{appName}` placeholder.

## Stack and layout

pnpm 10 workspace (use pnpm only; `preinstall` rejects npm/yarn). Node 24 is the target (Node 22 works locally). TypeScript throughout.

| Path | What |
|---|---|
| `artifacts/api-server` | Express 5 API under `/api/*`. Drizzle ORM + Postgres, Clerk auth (`@clerk/express`), esbuild bundle (`build.mjs` → `dist/index.mjs`), vitest. |
| `artifacts/watchtime` | React + Vite web app. TanStack Query, Radix/shadcn-style UI, wouter, vitest (+ a `test:browser` config). |
| `artifacts/watchtime-mobile` | Expo SDK 57 / React Native app (expo-router, Clerk Expo), jest. |
| `artifacts/mockup-sandbox` | Dev-only design canvas. Not shipped. |
| `lib/api-spec` | **OpenAPI source of truth.** Orval generates `lib/api-zod` (server validation) and `lib/api-client-react` (TanStack Query hooks). |
| `lib/db` | Drizzle schema (`src/schema`). Synced with `drizzle-kit push`. |
| `lib/app-config` | App name and public identity strings (single source). |
| `lib/dev-auth`, `lib/rating-regions` | Dev-only demo-auth contract; regional rating mapping. |
| `scripts` | Workspace scripts (typechecked as part of `pnpm run typecheck`). |
| `docs/` | `DEPLOYMENT.md` (env vars, first deploy), `RENAMING.md`, import API contract, mobile device/layout testing. |
| `.agents/memory/` | Detailed gotcha notes (mostly test-writing lessons). Index: `.agents/memory/MEMORY.md`. Read the relevant note before touching that area. |

Libs are source-exported (`exports` → `src/index.ts`), so the API bundle needs no lib build. A TypeScript project-reference consumer can still read stale `dist` declarations after a contract change: rerun codegen (below) before debugging "missing hook/field" errors.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm run typecheck                         # libs (tsc --build) + every artifact + scripts
pnpm --filter @workspace/api-spec run codegen        # after editing lib/api-spec/openapi.yaml
pnpm --filter @workspace/api-spec run codegen:check  # fails on contract drift
pnpm --filter @workspace/db run push       # sync schema to $DATABASE_URL (push-force to skip prompts)

pnpm --filter @workspace/api-server run build        # esbuild bundle
pnpm --filter @workspace/api-server run dev          # build + start with NODE_ENV=development
pnpm --filter @workspace/watchtime run dev           # Vite, PORT optional (default 5173), BASE_PATH default /
pnpm --filter @workspace/watchtime-mobile run dev    # expo start

pnpm --filter @workspace/api-server test             # whole API suite (needs Postgres + env, below)
pnpm --filter @workspace/api-server exec vitest run <path>   # ONE file (do not append `-- <path>` to `test`)
pnpm --filter @workspace/watchtime test              # web unit tests
pnpm --filter @workspace/watchtime-mobile test       # jest
pnpm run validate:mobile-release                     # mobile typecheck + jest + release font guard
```

### Running the API tests

They need a real Postgres and these env vars (dummy Clerk values are fine; without them requests 500 with "Publishable key is missing"):

```bash
export DATABASE_URL=postgres://user:pass@localhost:5432/watchtime_dev
export CLERK_PUBLISHABLE_KEY=pk_test_$(printf 'example.clerk.accounts.dev$' | base64)
export CLERK_SECRET_KEY=sk_test_dummy
export SESSION_SECRET=any-long-random-string
export NODE_ENV=test
pnpm --filter @workspace/db run push --force   # once, to create the schema
```

- Test files run serially (`singleFork`, `fileParallelism: false`). Several suites delete and restore whole tables, so never run two vitest invocations against the same `DATABASE_URL` at once.
- Tests that list shared catalog rows must scope with a unique search term; the DB persists between runs. Reset row timestamps before fake-clock ordering tests.
- Known flaky/time-sensitive: the 10k-alias test in `admin.aliases.test.ts` (30 s limit) and the Wikidata warning tests in `admin.safety-sync.test.ts`. Rerun the file before assuming a regression.
- `BASELINE.md` records which typecheck errors and test failures predate the migration work.

## Environment variables

`docs/DEPLOYMENT.md` is the authoritative list. Highlights: `DATABASE_URL`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NODE_ENV=production` in production, `APP_HOST`/`CUSTOM_DOMAIN` (Clerk proxy allowlist), `CORS_ALLOWED_ORIGINS`, `TRUST_PROXY_HOPS`, `SESSION_SECRET` (dev demo login only), `DOES_THE_DOG_DIE_*`. Web: `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PROXY_URL`. Mobile: `EXPO_PUBLIC_DOMAIN` (API host), `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_CLERK_PROXY_URL`. Never commit real keys; `.env*` is git-ignored except `.env.example`.

## Key behaviors

- **The first registered user becomes the only admin** (JIT provisioning in `api-server/src/middlewares/auth.ts`; enforced by the partial unique index `users_single_admin_idx`). On a fresh deploy the owner must sign up first.
- Visitors can browse, search and view safety without signing in; tracking requires auth.
- **Dev demo login** (`demo@watchtime.local`, signed with `SESSION_SECRET`) works only when `NODE_ENV=development`. It is always non-admin; production must reject the login route and demo tokens. Mobile UI gates must use the combined app-auth state, not Clerk's `isSignedIn` alone.
- The Clerk FAPI proxy (`/api/__clerk`) is active only in production with `CLERK_SECRET_KEY`, and only for hosts in `APP_HOST`/`CUSTOM_DOMAIN`. Liveness (`/api/healthz`) must never depend on host selection or Clerk.
- CORS is an allowlist from `CORS_ALLOWED_ORIGINS`; requests with no `Origin` (native apps, curl) pass. Keep that middleware ahead of routes.
- Safety contributions need ≥5 watched episodes+movies (`CONTRIBUTION_THRESHOLD`); approved contributions merge into a "WatchTime Community" safety record (that string is a stored data value — see `docs/RENAMING.md`).
- **Catalog sync.** TV/anime/documentary identities, episodes, cast and artwork come from the public TVmaze API (no key); film summaries (text only) from Wikipedia REST. Run `pnpm --filter @workspace/api-server exec tsx src/seed-real.ts` for a resumable sync (`--dry-run`, `--limit`, `--type`, `--allow-partial`); it is additive and preserves user tracking data. Pin curated TVmaze IDs and validate returned title/type/year/IMDb identity — never accept a search hit as an identity. A weekly in-process refresh runs inside the API, so run **one** API instance.
- **Do not re-request a TMDB key** (the owner declined). iTunes Search and `api.imdbapi.dev` were unreachable from the dev container — do not retry them.
- Safety records for real titles are `provider_unavailable` with empty items unless a licensed provider supplies them. Does the Dog Die uses the server-side API v3 (`DOES_THE_DOG_DIE_API_KEY`, `..._API_TIER` = `free|commercial|enterprise`, `..._COMMERCIAL_USE=true` only if the tier allows). Wikidata refreshes use the no-key SPARQL endpoint with exact verified IMDb IDs; supported labels are MPAA (P1657), FSK (P1981), BBFC (P2629), CNC (P2758) and never become fabricated numeric scores.
- Imports are additive and previewed. Never infer watched activity from a title, date or rating; reject unsupported/look-alike exports rather than guessing (see `docs/import-api-contract.md`, `.agents/memory/import-safety.md`).
- Artwork is not stored in the repo: TV posters are hotlinked from TVmaze's image CDN (allowed by its API terms). Film posters are **not** stored: Wikipedia's are non-free files that cannot be reused, so `ingestMovie` writes no image until a movie artwork source is chosen (`docs/OPEN_ITEMS.md`).

### Rate-limit cleanup

Each API process logs one aggregate `rate_limit_cleanup` event per scheduled batch (duration, deleted rows, batch cap, consecutive cap hits). Three consecutive full batches warn of a possible backlog (at most every 15 min). Metrics are process-local. To tune, change `RATE_LIMIT_CLEANUP_BATCH_SIZE` (500) or `RATE_LIMIT_CLEANUP_INTERVAL_MS` (60 s) in `api-server/src/middlewares/rateLimitCleanup.ts`; keep both `reset_time <= NOW()` predicates, the batch limit and `FOR UPDATE SKIP LOCKED`; never delete active counters. When checking per-IP limits, test in-process with the trusted proxy header set; an upstream proxy may replace a supplied `X-Forwarded-For`.

## Conventions and gotchas

**API / database**
- `lib/api-spec/openapi.yaml` is the contract. Edit it, run codegen, and commit generated output exactly as emitted (whitespace included; `codegen:check` diffs it). The codegen script rewrites `from 'zod'` → `from 'zod/v4'`; keep that step.
- Design endpoints as path-only or query-only: an operation with both path and query params makes Orval emit duplicate `*Params` exports (TS2308).
- Generated zod may coerce scalar query strings, silently accepting repeated keys; check raw `req.query` before parsing when duplicates must be a 400.
- Always invalidate Orval queries with the generated `getGet<Resource>QueryKey(...)` helpers; hand-built key arrays silently never match. Passing `{ query: { enabled } }` also requires a `queryKey` from the helper.
- Never interpolate a JS array into a raw drizzle `sql` tag (`= ANY`, `&&`): use `inArray` / `arrayOverlaps`, guard `length > 0`. It typechecks and fails at runtime.
- Schema: `lib/db/drizzle/*.sql` has no meta journal, so `drizzle-kit migrate` and `generate` are unreliable (generate would emit a full-schema rebuild). Use `push`; if you write a migration by hand, make it additive.
- Helpers called while holding row locks must use the transaction's connection, not the global pool (pool starvation deadlock).
- Cap enforcement shared by several workers needs a transaction-scoped advisory lock (see `shared-snapshot-retention`).
- Inspect raw timestamp text for malformed/`infinity` values; the driver turns them into plausible dates. Serialize unusable values as `null` in public responses.
- A CLI module imported by server code must gate its main routine on direct-entry identity **and** CLI filename; the bundler gives inlined modules the bundle's `import.meta.url` (see `bundled-cli-entry-guards`).
- Admin multi-mode list endpoints: make sure a new mode bypasses earlier generic early returns, and assert mode-specific response fields in tests.
- Unclassified rating corrections only re-route the provider's own value to a region; never edit provider label/score. Dismiss if it cannot be mapped.
- Search (`GET /api/titles`) writes the search text to `analytics_events`; treat that as collected personal data (privacy policy, retention). The text is whitespace-normalized and capped at 100 characters (`MAX_SEARCH_TEXT_LENGTH`, 400 above that; the web and mobile inputs set `maxLength={100}`). The route is rate-limited at 120 requests/minute per user or IP (`titlesSearchRateLimit`). Rows written before the cap are not trimmed, and there is still no automatic expiry. Any new limiter must also be added to the `rateLimiters` mock in `safety.mobile.test.ts`.

**Mobile**
- Personal query cache keys must carry the account identity (pending-auth, guest, and each user are separate scopes); capture the initiating account in mutation context and skip invalidation if it changed.
- Expo SDK 57: configure splash only via the `expo-splash-screen` plugin; omit top-level `expo.splash`.
- The Expo bundle can 500 on a missing workspace link even when Metro says it started; reinstall from the lockfile and check the bundle response.
- Native-device acceptance cannot be completed in a headless container; web-preview timings are diagnostics only. See `docs/watchtime-mobile-device-acceptance.md`.
- Release-bundle inspection: `NODE_ENV=production`, `EXPO_PUBLIC_*` set before export, `--no-bytecode`, export to a temp dir.
- Android/iOS bundle identifiers are permanent once published.

**Web**
- Radix slider: put accessible name/value text on `SliderPrimitive.Thumb`, not the root.
- Lazy routes in tests: await the lazy import inside `act`; never rely on a short timer.
- Admin page browser tests mount several independently queried panels; mock unrelated hooks to avoid cross-contamination and use exact text locators for pagination.

**Testing the test renderer (React Native)**
- Expo's jest renderer is order-sensitive: keep one cross-screen journey per test file, prefer one mounted screen for related transitions, and use reactive query mocks or a real QueryClient. Details in `.agents/memory/expo-*`, `react-native-event-simulation`, `mobile-cross-screen-cache-tests`.
- Baseline note: three mobile suites fail deterministically today (see `BASELINE.md`).

**Process**
- Anchor test patches with enough context to hit the intended block, then read the whole diff; after merges re-read the full edited test block and rerun the typecheck.
- After adding a workspace package or Drizzle table, verify the package link and DB schema before debugging data failures (`pnpm install --frozen-lockfile`, `db push`).

## Security and privacy posture (see `threat_model.md`, `BASELINE.md`)

- Production must run `NODE_ENV=production`. The API trusts `TRUST_PROXY_HOPS` proxy hops (default 1) for client IPs.
- No telemetry vendor is bundled; the Umami hook in `analytics.ts` is a no-op unless the host page loads it.
- Do not claim Saudi PDPL (or any regulatory) compliance in code or copy. Legal documents are drafts until reviewed by a lawyer.
