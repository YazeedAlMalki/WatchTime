# Renaming the product

"WatchTime" is a working name. The name lives in **one** place for code:

- `lib/app-config/src/index.ts` — `APP_NAME` (also `SUPPORT_EMAIL`, `APP_WEBSITE_URL`, both placeholders).

The web app, the mobile app UI strings, the API user-agent strings, the mood-discovery
translations (via the `{appName}` placeholder) and `index.html` (via `%APP_NAME%`) all read it.

## Things that cannot read it (change by hand)

| Where | What | Notes |
|---|---|---|
| `artifacts/watchtime-mobile/app.json` | `expo.name` (display name), `slug`, `scheme` | Display name is shown on the home screen. |
| `artifacts/watchtime-mobile/app.json` | iOS `bundleIdentifier`, Android `package` | **Permanent once published.** Do not change after a store release. |
| `package.json` names, `@workspace/*` | internal only | Leave them; users never see them. |
| `docker-compose.yml`, `.env.example` | database/user names | Internal only. |
| Stored data | `sourceName: "WatchTime Community"` rows in the database and seeds | A data value, not UI text. Changing it needs a data migration. |
| Dev demo login | `demo@watchtime.local` | Development only. |
| Legal documents | privacy policy, terms | Review by hand when the name changes. |
