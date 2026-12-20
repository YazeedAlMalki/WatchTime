# WatchTime mobile device acceptance

Use this checklist to test the mobile app on a physical iOS or Android device.

## Before testing the app

- From `artifacts/watchtime-mobile`, set `EXPO_PUBLIC_DOMAIN` (API host, no
  scheme) and `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in a local `.env` file, then
  run `pnpm dev` and open the project in Expo Go (or a development build).
- When WatchTime opens, its development-only **Phone preview checks** panel
  should report **Expo Go: Ready**.

## Reproduce splash failures in Expo Go

The development-only **Phone preview checks** panel includes two one-shot
failure checks. Open WatchTime in Expo Go and tap **Test setup failure** or **Test cleanup failure**. WatchTime saves that
choice locally and restarts; no source-code edits or workflow changes are
needed.

- **Setup failure:** startup metrics report `splash-prevent-error`, then the
  font-ready recovery path continues. The root navigation should still mount.
- **Cleanup failure:** startup metrics report `splash-hide-error` and the
  recovery error checkpoint. This reproduces a rejected splash hide; the
  navigation mount is covered by the startup contract test.
- Each choice is consumed once. Relaunch normally without selecting a test to
  return to an unforced startup. These controls are absent from production
  builds.
- The cleanup test can leave the native splash visible. Close Expo Go from the
  phone's app switcher, then reopen WatchTime from the Expo Go project list;
  the one-shot choice has already been consumed, so startup is unforced.

## Check fallback fonts in development

For a fallback-font run, start Metro with `EXPO_PUBLIC_SKIP_INTER_LOADING=1`
in its environment, then cold-start WatchTime in Expo Go. Only the exact value
`1` opts in, and only in development builds. The root font loader skips the Inter
loading hook and exercises the existing font-error recovery path: startup metrics
report `font-error` with source `font-loader-throw`, the splash is released, and
root navigation remains available. No font assets or typography styles change.

Remove the opt-in, restart Metro, and cold-start the app to return to normal
Inter loading. A full app restart is important in both directions: fonts already
registered in a running app cannot be unloaded by this switch. Production builds
ignore the opt-in, even if it is set.

This switch is testing support, not evidence that fallback text fits. Record
layout results separately on physical iOS and Android devices.

## Classify the result

- **Pass:** WatchTime opens on the device, the preview check shows ready, and
  the acceptance scenarios complete.
- **Blocked — tooling:** Expo Go or the Expo CLI cannot start or connect (for
  example no network route between phone and computer). Record it and stop; it
  is not evidence of an app defect.
- **WatchTime app failure:** WatchTime opened and then shows a reproducible
  crash, broken screen, or failed app behavior. Record the device, route, and
  visible error.
