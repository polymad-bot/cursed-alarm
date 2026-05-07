# MoverUp Alarm MVP Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Build an Android-first React Native alarm app that forces the user to scan printed QR codes across a wake-up routine.

**Architecture:** Start with a single Expo TypeScript app and build the product in vertical slices: onboarding, printable QR generation, alarm arming, and alarm runtime. Keep the first version Android-first because flashlight, volume escalation, brightness, and strict alarm behavior are materially more feasible there.

**Tech Stack:** Expo, React Native, TypeScript, AsyncStorage, Expo Camera, Expo Print, Expo Notifications, Android-first native capability review.

---

## Product assumptions

- Repo path: `/home/polymad/projects/moverup-alarm`
- GitHub repo: `https://github.com/polymad-bot/moverup-alarm`
- MVP supports up to 6 steps.
- MVP optimizes for Android first.
- iOS may get a limited fallback experience.

## Acceptance criteria

- User can edit predefined steps and add custom ones up to 6 total.
- App can generate printable QR codes on one A4/PDF page.
- User must scan the first QR during setup before alarms can be armed.
- Alarm screen is visually aggressive and opens QR scanner on demand.
- Correct QR scan advances or stops the current alarm step.
- Setup includes an explicit warning that uninstalling is the fallback if QR codes are unavailable.

---

### Task 1: Establish app structure and domain model

**Objective:** Create explicit types and folders for alarm steps, setup state, and runtime state.

**Files:**
- Create: `src/types/alarm.ts`
- Create: `src/data/defaultSteps.ts`
- Create: `src/features/setup/`
- Modify: `App.tsx`

**Steps:**
1. Create shared types for `AlarmStep`, `AlarmConfig`, and `AlarmRuntimeState`.
2. Move the hardcoded default steps out of `App.tsx`.
3. Refactor `App.tsx` into a lightweight composition root.
4. Run `npx tsc --noEmit`.

---

### Task 2: Build the setup flow UI

**Objective:** Let the user edit default actions and add/remove custom actions.

**Files:**
- Create: `src/features/setup/SetupScreen.tsx`
- Create: `src/features/setup/StepEditorCard.tsx`
- Create: `src/features/setup/useSetupDraft.ts`

**Steps:**
1. Render the predefined steps with editable labels and timing offsets.
2. Enforce a max of 6 steps.
3. Add validation for empty step names.
4. Add an explicit warning about uninstalling if QR codes are lost.
5. Run `npx tsc --noEmit`.

---

### Task 3: Add QR payload generation

**Objective:** Generate deterministic QR payloads for each configured step.

**Files:**
- Create: `src/features/qr/createStepQrPayload.ts`
- Create: `src/features/qr/qrTypes.ts`
- Test: `src/features/qr/createStepQrPayload.test.ts`

**Steps:**
1. Define the QR payload schema.
2. Generate a per-step payload using local identifiers.
3. Add tests for payload stability and uniqueness.
4. Run the QR unit tests.

---

### Task 4: Build printable PDF output

**Objective:** Generate a printable A4 sheet with up to 6 labeled QR codes.

**Files:**
- Create: `src/features/print/buildQrSheetHtml.ts`
- Create: `src/features/print/PrintSheetScreen.tsx`
- Add dependency: QR rendering/HTML generation helper

**Steps:**
1. Build A4 HTML with a 2x3 QR layout.
2. Include labels for each step.
3. Connect the screen to `expo-print`.
4. Verify the output renders in Expo/web preview.

---

### Task 5: Require first-scan activation

**Objective:** Prevent alarm activation until the user scans the first QR code once.

**Files:**
- Create: `src/features/activation/ActivationScreen.tsx`
- Create: `src/features/activation/validateActivationScan.ts`
- Modify: persistent config state files

**Steps:**
1. Add an activation gate after printing.
2. Open the camera scanner and validate only the first configured QR.
3. Persist `isArmedEligible=true` only after a correct scan.
4. Run `npx tsc --noEmit`.

---

### Task 6: Add alarm scheduling and persistence

**Objective:** Save the routine and let the user arm a scheduled alarm.

**Files:**
- Create: `src/features/schedule/ScheduleScreen.tsx`
- Create: `src/state/alarmStore.ts`
- Create: `src/storage/alarmStorage.ts`

**Steps:**
1. Add alarm time selection.
2. Persist the config and activation state.
3. Use `expo-notifications` for MVP alarm triggers.
4. Verify restore-on-launch behavior.

---

### Task 7: Build the active alarm screen

**Objective:** Implement the alarm runtime UI and step-by-step QR completion logic.

**Files:**
- Create: `src/features/alarm/AlarmScreen.tsx`
- Create: `src/features/alarm/useAlarmRuntime.ts`
- Create: `src/features/alarm/validateAlarmScan.ts`

**Steps:**
1. Render the white alarm screen.
2. Add a small scanner button at the bottom.
3. Enforce scanning the expected QR only.
4. Advance to the next step after the configured delay.
5. Keep the alarm active until the sequence is completed.

---

### Task 8: Evaluate device-control constraints

**Objective:** Audit what can be implemented in Expo versus what needs native Android modules.

**Files:**
- Create: `docs/device-capabilities.md`

**Steps:**
1. Verify flashlight support path.
2. Verify brightness control path.
3. Verify whether gradual volume ramp is possible from JS-only code.
4. Decide whether to eject / use custom dev client.

---

### Task 9: Prepare Android-first MVP release path

**Objective:** Make the repo ready for collaborative development and testing.

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `docs/testing.md`
- Modify: `README.md`

**Steps:**
1. Add typecheck and lint CI.
2. Document Android emulator/device testing.
3. Document known iOS limitations.
4. Push the first milestone branch and open a PR.
