/**
 * Single source of truth for the product name and public identity strings.
 *
 * "WatchTime" is a working name. To rename the product, change APP_NAME here
 * and the two native display names listed in docs/RENAMING.md (they live in
 * app.json, which cannot import code).
 */
export const APP_NAME = "WatchTime";

/** Lower-case token used in machine identifiers such as user-agent strings. */
export const APP_SLUG = APP_NAME.toLowerCase();

/**
 * Public contact address shown on the support/privacy pages.
 * PLACEHOLDER: the owner must replace this with a real, monitored mailbox
 * before launch.
 */
export const SUPPORT_EMAIL = "support@example.com";

/** Public website URL used in user-agent strings. PLACEHOLDER until a domain is bought. */
export const APP_WEBSITE_URL = "https://watchtime.example";
