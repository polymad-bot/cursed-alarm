# MoverUp Alarm

React Native / Expo starter for a QR-driven alarm clock that forces the user to complete real-world wake-up steps.

## Product summary

The app flow from the attached spec:

1. First launch opens a setup flow.
2. Setup starts with 3 predefined actions:
   - Enter the shower
   - Wash face and brush teeth
   - Prepare breakfast
3. User can customize the routine and add more steps up to 6 total.
4. Each step is represented by a QR code that must be physically scanned to dismiss or advance the alarm.
5. The app generates a printable A4/PDF page containing all QR codes.
6. The user must scan the first QR once during setup to activate the alarm system.
7. Alarm UI should be a bright white screen with sound escalation, flashlight support, and QR scanning.
8. If the QR codes are unavailable, the user must uninstall the app to stop the alarm.

## Current status

Initial scaffold completed:
- Expo + React Native TypeScript app created
- GitHub repo created: `polymad-bot/moverup-alarm`
- `App.tsx` replaced with an MVP concept screen summarizing core flows and constraints
- implementation plan added under `docs/plans/`

## Recommended architecture

- **App shell:** Expo Router or plain React Navigation
- **State:** Zustand or Redux Toolkit for alarm config + runtime state
- **Persistence:** AsyncStorage + secure storage for alarm activation state
- **QR scanning:** `expo-camera` or `expo-barcode-scanner`
- **PDF/print:** `expo-print` + generated HTML template
- **Brightness / flashlight / alarm behavior:** likely requires native modules or Expo-compatible packages; Android-first is more realistic for strict alarm behavior
- **Notifications / scheduling:** `expo-notifications` for MVP, but exact alarm-clock-grade behavior may require native Android work

## Important feasibility notes

This product touches OS-level behaviors that mobile platforms limit heavily:

- **iOS** may not allow the full "unstoppable until QR scan" behavior.
- **Flashlight auto-on**, **max brightness**, **volume ramp**, and **reliable background alarm** are all platform-sensitive.
- The strictest version of this app is much more feasible on **Android first**.

## Suggested milestones

1. Build onboarding and step editor.
2. Generate QR payloads and printable PDF sheet.
3. Require first QR scan to arm alarms.
4. Build alarm runtime screen with QR validation.
5. Add scheduling and local persistence.
6. Add Android-specific brightness / torch behavior.
7. Evaluate iOS fallback behavior.

## Local commands

```bash
cd /home/polymad/projects/moverup-alarm
npm install
npm run start
npm run web
npx tsc --noEmit
```

## Open questions

1. Android-only first, or do you want iOS in scope from day one?
2. Should custom QR codes be printable with labels/icons?
3. Do you want multiple alarms or just one daily routine for MVP?
4. Should the QR payloads be user-specific/secret, or simple local tokens?
