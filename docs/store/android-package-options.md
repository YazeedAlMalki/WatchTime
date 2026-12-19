# Android package name — DECISION NEEDED (not set)

`expo.android.package` is **permanent once the app is published** on Google Play (it
cannot be changed later; a new id means a new app listing with no users or reviews).
It is currently **unset on purpose**, so an Android build will fail until you choose.
The iOS `bundleIdentifier` (`com.watchtime.mobile`) is also a permanent placeholder — use
the same scheme for both.

Because "WatchTime" is a working name and no domain has been bought, pick an id that will
not need to change if the name does:

1. **Wait for the domain, then reverse it** — `com.<yourdomain>.app` (e.g. domain
   `example.com` → `com.example.app`). Most conventional; proves ownership; recommended.
   Costs a delay until the domain is bought.
2. **A name-neutral id under a namespace you already control** — e.g. a GitHub-based
   `io.github.<handle>.tracker` style. No purchase needed, unaffected by a rename. The
   handle becomes visible in the id, which is acceptable but looks informal.
3. **A short brand-neutral id you own the right to, decided now** — e.g.
   `app.<chosen-word>` — only if you are sure you will keep that word; a rename of the
   product later would not change the id, but the id would look unrelated to the product.

Rule: avoid including the working name "watchtime" in the id (option 1/2 handle this).

When you choose, hand it back and I will set `android.package` and `ios.bundleIdentifier`
in `app.json`, and EAS (`eas.json` is ready: development / preview / production profiles).
Also needed from you before the first build: an Expo account, `eas init` (links the
project id), a Google Play developer account and an Apple Developer account.
