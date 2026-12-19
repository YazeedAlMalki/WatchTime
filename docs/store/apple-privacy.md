# Apple App Privacy answers (draft)

DRAFT, derived from the code. Verify against Clerk's own disclosures before submitting;
Clerk (sign-in provider) is a third party whose SDK is part of the app.

**Do you or third-party partners collect data from this app?** Yes.
**Tracking** (linking data with other companies' data for ads, or sharing with data
brokers): **No.** No ads, no analytics vendor, no data sale. → no App Tracking
Transparency prompt is needed.

| Apple data type | Collected? | Linked to the user? | Used for tracking? | Purpose | Source in code |
|---|---|---|---|---|---|
| Contact info → **Email address** | Yes | Yes | No | App functionality (account) | `users.email` from Clerk |
| Contact info → **Name** | Yes (optional, from sign-in provider) | Yes | No | App functionality | `users.name` |
| **User ID** | Yes | Yes | No | App functionality | Clerk user id |
| **Other user content** (watchlist, watched titles/episodes, mood choices, imported history rows) | Yes | Yes | No | App functionality | tracking / mood / imports tables |
| **Customer support / other user content** (safety contributions, reports, feedback messages) | Yes | Yes (feedback can be sent signed-out → not linked) | No | App functionality; moderation | contributions, reports, feedback |
| **Search history** (catalog search text) | Yes | **No** (stored without account id, email or IP) | No | Analytics (popularity counts) | `analytics_events` |
| **Product interaction** (title/safety page views) | Yes | **No** | No | Analytics | `analytics_events` |
| Diagnostics (crash/performance) | **No** by our code | – | – | – | no crash reporter bundled |
| Location, contacts, photos, health, financial, purchases, browsing history, sensitive info | **No** | – | – | – | – |
| Identifiers → **Device ID** / advertising ID | **No** by our code | – | – | – | Clerk may keep session/device info; **verify** |

Notes
- Anything Clerk collects for sign-in security (IP address, device/browser type of
  sessions) should be checked against Clerk's documentation and added if Apple requires
  disclosure for SDK-collected data.
- Data is encrypted in transit only if the deployment serves HTTPS — a deployment
  requirement, see `docs/DEPLOYMENT.md`.

## Sign in with Apple
- Implemented as Clerk's `oauth_apple` strategy, next to Google, on the sign-in screen.
- **Owner must still:** enable the Apple provider in the Clerk dashboard (needs an Apple
  Developer account: Services ID, key, team id), and add the redirect URL Clerk shows.
- **Account deletion and Apple:** Apple expects tokens to be revoked when an account that
  used Sign in with Apple is deleted. In-app deletion deletes the Clerk user; **check in
  Clerk's documentation/support whether deleting a user revokes the Apple grant**, and
  hand back to me if a manual revoke call is required.
- Guideline 1.2 (user-generated content): contributions are moderated before use, can be
  reported (Report this content / report reasons), contributors can be blocked by the
  admin, a filter hides community notes, and the support page has contact details.
  Note the merge into published community records is not built yet (`docs/OPEN_ITEMS.md`).
