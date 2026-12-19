# Google Play Data safety answers (draft)

DRAFT, derived from the code. Verify Clerk's SDK behaviour before submitting.

**Does the app collect or share any of the required user data types?** Yes.
**Is all collected data encrypted in transit?** Yes — *only if* the API is served over
HTTPS (required by `docs/DEPLOYMENT.md`).
**Do you provide a way for users to request that data be deleted?** Yes — in-app
(Profile → Delete account) and on the web support page. Deletion URL to enter:
`[https://SITE]/support`.

| Data type | Collected | Shared with third parties | Optional? | Purpose |
|---|---|---|---|---|
| Personal info → Email address | Yes | No (processors only: Clerk, hosting) | Required for an account | Account management, App functionality |
| Personal info → Name | Yes | No | Optional | Account management |
| Personal info → User IDs | Yes | No | Required for an account | Account management |
| App activity → Other user-generated content (watchlist, watched history, mood choices, imports, contributions, reports, feedback) | Yes | No | Optional (needs an account) | App functionality |
| App activity → App interactions / Search history | Yes — **not linked to the user** | No | Collected for everyone | Analytics |
| Location, Contacts, Photos, Files, Financial, Health, Messages, Audio, Calendar | No | – | – | – |
| Device or other IDs | No (by our code) — **verify Clerk's SDK** | – | – | – |
| App info and performance (crash logs, diagnostics) | No | – | – | – |

"Shared": Google distinguishes sharing from passing data to a service provider acting on
our behalf. Clerk (sign-in) and the hosting/database provider act on our behalf, so they
are processors, not "shared". Confirm this reading with the lawyer.

**Data safety: security practices** — data encrypted in transit (with HTTPS); users can
request deletion; independent security review: **No**.

## Other Play declarations
- Ads: No. In-app purchases: No. Target audience: 13+ (not designed for children — do not
  opt into Families). News app: No. Government app: No.
- **User-generated content policy:** report mechanism, moderation and contributor block
  exist (see `apple-privacy.md`); the merge of approved contributions into public records
  is not built yet.
- Account deletion policy: in-app path + web link are required — both exist.
- **Closed testing before production:** a new personal Play developer account must run a
  closed test with real testers before it may publish. The owner must recruit testers.
