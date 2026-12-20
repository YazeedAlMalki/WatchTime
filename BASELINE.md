# BASELINE — state of `main` before any changes

Captured 2026-12-19 on branch `claude/gallant-brown-mfw1oi` at commit `c5ea4b4` (identical to `main`).
Nothing was fixed or modified to produce these results. Task 9 compares against this file.

## Environment used

- Node v22.23.5, pnpm 10.28.0 (the Replit config asked for Node 24; this machine has 22).
- Local PostgreSQL 16, schema applied with `pnpm --filter @workspace/db run push --force`.
- API tests need these env vars, which Replit used to supply as secrets. Without them most
  admin tests return HTTP 500 ("Publishable key is missing"), so the **first** run, without them,
  was not a fair baseline. Values below are dummies:
  `DATABASE_URL`, `CLERK_PUBLISHABLE_KEY` (any well-formed `pk_test_…`), `CLERK_SECRET_KEY`,
  `SESSION_SECRET`, `NODE_ENV=test`.

## 1. Typecheck — FAILS (2 errors)

Command: `pnpm run typecheck`

| Package | Result |
|---|---|
| libs (`tsc --build`) | pass |
| `artifacts/api-server` | **fail** — 2 errors |
| `artifacts/watchtime` (web) | pass |
| `artifacts/watchtime-mobile` | pass |
| `artifacts/mockup-sandbox` | pass |
| `scripts` | pass |

Both errors are in one test file: `artifacts/api-server/src/lib/catalog-refresh.test.ts` lines 3332 and 3349,
`TS18048: 'selected' is possibly 'undefined'`.

`pnpm run validate:api-contract` equivalent (`api-spec codegen:check`): pass, no files changed.

## 2. Tests — FAIL

| Suite | Result |
|---|---|
| API (`vitest`, with env above) | **23 failed / 517 passed** (540), 2 of 33 files fail, 1 unhandled error |
| Web (`artifacts/watchtime`, vitest) | pass — 132 / 132 |
| Mobile (`artifacts/watchtime-mobile`, jest) | **10 failed / 224 passed** (234), 3 of 25 suites fail |

API failures (identical on two separate runs):
- `src/seed-real.test.ts` — 21 failures (catalog sync / scheduler recovery tests: "isolates a failed source item…",
  "records a detached worker failure…", "keeps the existing refresh pending when startup recovery fails", etc.)
- `src/routes/safety.mobile.test.ts` — 2 failures (approved community contribution does not produce a
  "WatchTime Community" safety record: "deletes the safety record when its only approved contribution…",
  "strips only the rejected contribution…")

Mobile failures (identical on two runs, also when run alone):
- `__tests__/public-browsing-auth-unavailable.test.tsx` — 5 failures
- `__tests__/title-recent-activity.test.tsx` — failing
- `__tests__/watchlist-account-switch-mutations.test.tsx` — 1 failure

Not verified here: these may be real bugs, Node 22 vs 24 differences, or test-order effects. They are
recorded as pre-existing, not investigated.

Raw first run **without** the env vars (for reference only): API 184 failed / 356 passed.

## 3. Security ship-check (read-only)

```
VERDICT: SHIP WITH CONDITIONS

Blocking (fix before launch):
  1. Unauthenticated remote crash / DoS from outdated server dependencies (pnpm audit --prod):
     - body-parser <2.4.0 (via express 5): one request with a Content-Encoding header can crash the process.
     - compression <1.8.2 (direct dep, app.ts uses it): aborted connections leak zlib streams -> memory exhaustion.
     - http-proxy-middleware <4.2.2 (direct dep, Clerk proxy, production only): unauthenticated gateway crash.
     Fix: bump/override to patched versions (body-parser >=2.4.0, compression >=1.8.2, http-proxy-middleware >=4.2.2).
  2. Production must run with NODE_ENV=production. The demo login (demo@watchtime.local / watchtime-demo,
     hardcoded in lib/dev-auth) and the `dev-auth` routes are only disabled when NODE_ENV !== "development".
     The `dev` script sets NODE_ENV=development; the deploy config must never do that.
  3. First registered user becomes the only admin (middlewares/auth.ts). On a fresh production database,
     whoever signs up first owns the admin console. The owner must sign up first, before the URL is shared.

Fix within the first week:
  1. GET /api/titles has no rate limit and writes the raw search string (no length cap) to analytics_events
     for every request: an unauthenticated caller can grow the table without bound.
  2. zod (<4.6.6, lib/api-zod) allows memory exhaustion on oversized arrays; bump it, and cap array lengths
     in request schemas.
  3. proxy-addr advisory (critical in audit) — not reachable as configured (app uses `trust proxy` = 1 hop, not a
     subnet), but upgrade anyway.
  4. CORS allowlist currently only knows Replit hostnames; after Replit removal it must come from config
     (handled in task 2). Add security headers (CSP, HSTS, nosniff) at whichever host serves the website.
  5. Add `.env*` to .gitignore (not present today). Several handlers use parseInt(:id) without NaN checks
     (500 instead of 404) and invalid `type` filter values cause 500s.
  6. No logging of auth failures; no documented vulnerability-report contact (the support page in task 5 helps).
  7. Mobile dependency advisories (shell-quote, cross-spawn, node-forge, ws …, 2 critical, 18 high) are all in
     Expo build tooling, not shipped in the app bundle; refresh on the next Expo upgrade.

Accepted for now (and why that's defensible):
  1. No secrets in the working tree or git history (checked for key/URL/private-key patterns and key files across all revisions).
  2. Authn/authz: every tracking/import/safety-write route uses requireAuth and scopes queries by req.userId;
     all /api/admin/* is behind requireAdmin; imports are owner-checked. No IDOR found. All DB access is via
     Drizzle parameterized queries; no shell/eval/outbound fetch from user input (no SSRF).
  3. Errors return a generic 500; stack traces go to logs only; auth headers and cookies are redacted from logs.
  4. Rate limits exist on feedback, stats, imports, safety reports/contributions. Admin actions have an audit log.

Not verifiable from code — confirm manually:
  1. Hosting: TLS termination, database not publicly reachable, backups and a tested restore.
  2. Clerk production instance settings (allowed origins, providers, session lifetime).
  3. Security headers and cookie flags on the website host.
  4. Which third parties will hold user data (Clerk, host, database provider).
```

→ Recommended next: fix the three blocking items above (task 2 covers 2 and part of 1), then re-run ship-check in task 9.

---

## Final check (after all nine tasks) — compared with the baseline above

| Check | Baseline | Final |
|---|---|---|
| Typecheck | 2 errors (`catalog-refresh.test.ts` 3332/3349) | **Same 2 errors**, nothing new; `codegen:check` passes |
| API tests | 23 failed / 517 passed | 23 failed (same 21 `seed-real` + 2 `safety.mobile`) + 3 `admin.safety-sync` Wikidata tests that failed in the full run and **pass when the file is rerun** (known time-sensitive); 522 passed. New: `account.test.ts` (5), `contributor-block.test.ts` (3) |
| Web tests | 132/132 | **139/139** |
| Mobile jest | 10 failed / 224 passed (3 suites) | 9 failed / 228 passed — same two suites, plus one baseline test (`watchlist-account-switch-mutations`) that passes intermittently |
| `pnpm audit --prod` | body-parser / compression / http-proxy-middleware / proxy-addr blocking advisories | Those are fixed. Remaining server-side: zod (<4.6.6, needs a 3→4 major bump) and 6 moderate; the 2 critical + 18 high are all mobile dev tooling (Expo CLI chain) |
| Secrets | none found | none found in the tree or in git history (`.env.example` only) |

A regression found and fixed on the way: adding the account-deletion rate limiter broke
`safety.mobile.test.ts` (its module mock lacked the new export). Fixed; the file is back to its two
baseline failures.

Security verdict (ship-check): **SHIP WITH CONDITIONS** — unchanged conditions, see the final report.

### Follow-up: typecheck errors and zod (2026-12-20)

- The 2 `catalog-refresh.test.ts` type errors are fixed (`runCatalogSync`'s `items` parameter is
  optional because of its default; the test now falls back to `[]`). `pnpm run typecheck` is clean.
- zod upgraded 3.25.76 → 4.6.7 through the workspace catalog (`pnpm-workspace.yaml`). The generated
  validators already imported `zod/v4`, so no code changes were needed. `codegen:check`, typecheck,
  web (139/139) and a production web/API build pass; API tests are back to exactly the 23 baseline
  failures; mobile unchanged (10 baseline failures).
- `pnpm audit` still lists zod 3.25.76, but only inside Expo's CLI (`@expo/cli`), a build tool that
  is not shipped in the app. Left alone: overriding it could break Expo; it goes away with an Expo upgrade.
- `zod-validation-error` (used by the Orval code generator, dev only) now warns about an unmet peer
  (`zod@^3.24.4` vs 4.x); codegen still runs and produces identical output.

## Follow-up: `/api/titles` rate limit and search-text cap (2026-12-20)

- `GET /api/titles`: 120 requests/minute per user or IP; `q` is whitespace-normalized,
  capped at 100 characters (400 above), and a repeated `q` is a 400. The stored analytics
  text is the normalized value. Web and mobile search inputs set `maxLength={100}`.
- New tests: `routes/titles-search-limit.test.ts` (4). OpenAPI updated, `codegen:check` clean.
- Typecheck clean. API suite: only the baseline failures (21 `seed-real`, 2 `safety.mobile`);
  the 3 Wikidata tests in `admin.safety-sync` failed once in the full run and pass on rerun
  (known flaky). Web 139/139. Mobile: the 10 baseline failures, unchanged.
