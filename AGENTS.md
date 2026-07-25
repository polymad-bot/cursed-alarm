# Repository Guidelines

## Project Structure & Module Organization

The app entry points are `index.ts`, `App.tsx`, and the Expo configuration in `app.json`. Application code lives under `src/`: keep screens and domain logic grouped by feature in `src/features/<feature>/`, shared types in `src/types/`, and defaults in `src/data/`. Unit tests currently live in `src/__tests__/`. Static images and alarm sounds belong in `assets/`; architecture notes and plans belong in `docs/`.

`plugins/withMoverUpAndroidAlarm.js` generates the native exact-alarm integration during Expo prebuild. Treat that plugin as the source of truth for generated native behavior. The `android/` directory is generated and contains Gradle build output; avoid committing caches or generated artifacts.

## Build, Test, and Development Commands

- `npm install` installs the locked dependencies.
- `npm start` starts the Expo/Metro development server.
- `npm run android` builds and launches the Android development app.
- `npm run web` launches the Expo web target.
- `npm test` runs the Vitest suite once.
- `npm run typecheck` runs strict TypeScript checks without emitting files.
- `npx expo prebuild --platform android` regenerates native Android code and applies the local config plugin.
- From `android/`, run `.\gradlew.bat assembleDebug`; the APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

## Coding Style & Naming Conventions

Use strict TypeScript, four-space indentation, double quotes, semicolons, and trailing commas in multiline constructs. Name React components and files in `PascalCase` (`AlarmScreen.tsx`); use `camelCase` for functions, hooks, and logic modules (`useAlarmPresentation`, `alarmSchedule.ts`). Keep platform APIs behind small services or planning helpers so core alarm and QR logic stays testable. No formatter or linter script is currently configured; match neighboring code and run the type checker.

## Testing Guidelines

Vitest is the unit-test framework. Name test files `*.test.ts` and place them in `src/__tests__/` or beside a feature when that improves ownership. Add focused tests for QR validation, scheduling boundaries, routine progression, and error cases. There is no enforced coverage threshold; every behavior change should include a regression test. Run `npm test` and `npm run typecheck` before submitting.

## Commit & Pull Request Guidelines

Recent history primarily follows Conventional Commits such as `feat: add native android alarm runtime` and `docs: update local android build instructions`. Use an imperative, scoped summary; prefer `feat:`, `fix:`, `test:`, `docs:`, or `chore:`. Pull requests should explain user-visible behavior, list verification commands, link related issues, and include screenshots or recordings for UI changes. Call out Android permission, exact-alarm, foreground-service, or generated-native changes explicitly, including physical-device testing performed.
