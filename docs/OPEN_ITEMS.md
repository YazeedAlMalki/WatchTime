# Open items

Running list of things that were found but not done, and why. Updated as the
migration work proceeds.

## Replit backlog (task 4)

**No backlog was found in the repository.** Searched: `replit.md` (now folded into
`CLAUDE.md`), all `.agents/memory` notes, `docs/`, `threat_model.md`,
`seo_strategy.md`, `reports/`, TODO/FIXME/"backlog"/"roadmap" markers in source,
and every deleted or renamed file in git history. The Replit project-task list was
stored on Replit's side and is not part of the repo export.

The intended order was: user data, then tracking, then import. With no items to
work from, nothing was done for this task. To pick it up, paste or export the task
list from Replit and hand it back.

## Known failures that predate this work (see BASELINE.md)

- ~~API typecheck: 2 errors in `catalog-refresh.test.ts`~~ — fixed 2026-12-20.
- API tests: 21 failures in `seed-real.test.ts`, 2 in `safety.mobile.test.ts`.
- Mobile jest: 10 failures across `public-browsing-auth-unavailable`,
  `title-recent-activity`, `watchlist-account-switch-mutations`.

## Legal and credits (task 5) — placeholders to fill

All legal pages are **DRAFT** and need a lawyer. Bracketed placeholders remain for:
operator name and address, support email (`SUPPORT_EMAIL` in `lib/app-config`),
website URL (`APP_WEBSITE_URL`), data retention periods, hosting and database
locations, governing law, minimum age. The privacy policy states that hosting may be
outside Saudi Arabia; its PDPL section is marked NEEDS LAWYER REVIEW and claims no
compliance.

Not covered by account deletion (disclosed in the privacy policy): the admin account
(deleting it would let the next signup become admin), and anonymous analytics rows
(they carry no user id, so they cannot be matched to a person).

Fixed (2026-12-20): `GET /api/titles` is rate-limited (120 requests/minute per user or
IP) and search text is whitespace-normalized and capped at 100 characters before it is
stored in `analytics_events`. Still open: analytics rows have no automatic expiry, and
rows written before the cap are not trimmed. A fresh deployment starts empty.

## Real catalog data (task 6)

- **TV / anime / documentaries: done.** `seed-real.ts` pulls identities, episodes,
  cast and posters from TVmaze. A live dry run (3 shows) succeeded. TVmaze data is
  CC BY-SA 4.0, credited by linking to TVmaze (credits page, title pages, mobile
  About screen); its API docs allow hotlinking posters from its image CDN. The
  production sync is run by the owner after deploy (see `docs/DEPLOYMENT.md`).
- **Demo content removed.** The fictional seed (`seed.ts`) and its 24 posters and
  backdrops were deleted; nothing referenced them.
- **Movies: BLOCKED, needs a decision.** Film text comes from Wikipedia (CC BY-SA,
  credited). Wikipedia film posters are non-free "fair use" uploads valid only on
  Wikipedia, so the sync no longer stores them. Films currently have no poster.
  No movie artwork source has been chosen; options are in the final report.

## Community contribution tools (task 7)

Added: an "Offensive or abusive content" report reason and a per-source "Report this
content" button on community safety cards (mobile); a device-level "Hide community
safety notes" filter (Profile); and an admin "Reject & block contributor" action that
stops further submissions (reversible through the API with `blockContributor: false`;
no web UI to list or lift blocks yet).

Finding: approved contributions are **not yet merged** into a published "WatchTime
Community" record. Two `safety.mobile.test.ts` tests that cover this already failed in
the baseline. Until that merge exists, other users never see contributed text, so
report, filter and block act on a feature that is not yet live. Revisit these tools
(and the store UGC answers) when the merge is built.
