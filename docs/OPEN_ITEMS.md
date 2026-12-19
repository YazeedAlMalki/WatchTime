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

- API typecheck: 2 errors in `catalog-refresh.test.ts` (`'selected' is possibly 'undefined'`).
- API tests: 21 failures in `seed-real.test.ts`, 2 in `safety.mobile.test.ts`.
- Mobile jest: 10 failures across `public-browsing-auth-unavailable`,
  `title-recent-activity`, `watchlist-account-switch-mutations`.
