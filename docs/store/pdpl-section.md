# Saudi PDPL section — NEEDS LAWYER REVIEW

**This document makes no claim that WatchTime complies with the Saudi Personal Data
Protection Law (PDPL) or any other law.** It lists facts a lawyer will need.

Facts from the code (as of this draft):
- Personal data processed: email, optional name, user id, watchlist/watched history,
  mood choices, imported history rows, contributions/reports/feedback (feedback may be
  anonymous), abuse-prevention counters keyed by account id or IP address.
- Account-free usage counts (search text, title names) with no account id, email or IP.
- Processors: Clerk (sign-in), the hosting and database providers (not yet chosen),
  Google (OAuth sign-in; website fonts), Apple (Sign in with Apple), TVmaze/Wikipedia
  (catalog only; no user data sent).
- Hosting may be **outside Saudi Arabia**; cross-border transfer rules are for the lawyer.
- Deletion: in-app, full (except the admin account, and anonymous usage counts, and
  backups until expiry). Export: by email request only (no self-service export yet).
- No retention schedule is implemented for the account-free usage counts.

Questions for the lawyer: legal basis and consent wording; whether registration with the
authority is needed; cross-border transfer conditions; breach-notification duties;
minimum age; data-subject-request process and timing; whether a representative or DPO is
needed; Arabic-language notice.
