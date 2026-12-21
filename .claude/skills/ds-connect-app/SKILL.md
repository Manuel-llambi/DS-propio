---
name: ds-connect-app
description: 'Trigger: a ds_ui widget PR was merged, conectá la app, connect the app, use the new widget in the app. Wire a merged Flutter widget into each consumer app where that app says it goes.'
license: Apache-2.0
metadata:
  author: 'Manuel Aguilar'
  version: '1.0'
---

# ds-connect-app

## Activation Contract

Load when a PR that adds or changes a widget in `packages/ui_dart/` has been merged into `main`, or
when the owner asks to connect a widget to an app. The `PostToolUse` hook in `.claude/settings.json`
reminds you to watch such a PR right after `gh pr create`; when the watch reports `MERGED`, run this
skill without waiting to be asked.

## Hard Rules

- **The app decides where a widget goes, not this repo.** Each consumer app keeps an adoption table
  (its location is in [`consumers.json`](./consumers.json)). Connect only the rows whose DS component
  matches the merged widget and whose status is pending. A widget with no pending row is reported,
  not placed: ask the owner where it goes and add the row first.
- Work on a new branch of the app, never on its `main`. Follow the app's own `CLAUDE.md` / `AGENTS.md`
  (tests, docs, commit rules).
- Never commit, push or open a PR without the owner's ask. The automation ends at a verified working
  tree and a report.
- Never change the DS widget from the app side. If the app needs something the widget lacks (a prop,
  a size), stop and report it: that is a DS change (`ds-change`), in this repo first.
- Never work around a widget's look in the app. A DS widget whose text shows an underline or the
  yellow fallback outside a `Material` breaks ADR 0015, rule 10: fix it in `packages/ui_dart`
  (`DsTextStyleScope`, its guard test), not with a wrapping `Material` in the app.
- Never invent a rule exception in the app (for example, keeping a smaller size than a rule allows).
  Report the conflict and let the owner decide.

## Steps

1. **DS on `main`.** In this repo: switch to `main`, pull, delete the merged branch locally and on the
   remote. The apps depend on this checkout by path, so the widget is now available to them.
2. **Read the adoption table** of each app in [`consumers.json`](./consumers.json). Collect the pending
   rows for the merged widget's DS component. None → report and stop.
3. **Branch the app** from an up-to-date `main` (`feat/ds-<widget>-<place>`). Leave unrelated
   untracked files alone.
4. **Swap each row's piece** for the widget, mirroring how earlier widgets were connected (the app's
   git log shows them). Remove only what becomes unused. Update the app's tests to assert the DS look
   through the widget's test keys.
5. **Update the app's docs**: mark each row **connected (date)**, and record the change where the app
   records decisions.
6. **Verify** with the app's own checks (for a Flutter app: `dart format`, `flutter analyze`,
   `flutter test`). Remind the owner that a running app needs a full relaunch, not a hot reload, to
   pick up new package code.
7. **Report** what changed, the check results, and any visible behaviour change; then ask about
   commit and PR.
