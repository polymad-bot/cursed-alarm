# MoverUp Alarm

Android-first React Native / Expo starter for a QR-driven alarm clock that forces the user to complete real-world wake-up steps.

## Implemented in this MVP

- Setup flow with 3 predefined steps:
  - Enter the shower
  - Wash face and brush teeth
  - Prepare breakfast
- Custom steps up to 6 total
- Per-step custom delay in seconds
- Per-step emoji/icon
- Per-step custom QR label text
- Printable QR sheet generation via PDF (`expo-print`)
- First QR activation gate before the alarm can be armed
- One alarm routine only
- Real camera QR scanning via `expo-camera`
- Manual payload fallback while iterating
- Exact-ish next-occurrence local notification scheduling via `expo-notifications`
- Android build-time exact-alarm / foreground-service permission groundwork via a local Expo config plugin
- Automatic re-arming of the following occurrence when an alarm notification fires
- Bundled looping alarm tone playback with ramped in-app volume via `expo-av`
- Alarm runtime screen with expected-step QR validation
- Brightness boost on alarm screen via `expo-brightness`
- Keep-awake lock while alarm mode is active via `expo-keep-awake`
- Torch-enabled scanner during alarm flow
- AsyncStorage persistence for the saved routine
- Unit-tested routine + QR validation/scheduling logic

## Current flow

1. Setup screen
   - edit routine name
   - choose alarm sound label
   - edit predefined steps
   - add/remove custom steps
2. Printable QR sheet screen
   - preview each QR code
   - generate printable PDF
3. Activation screen
   - validate the first QR before arming is allowed
   - use live camera scan or manual payload fallback
4. Schedule screen
   - store one alarm time
   - arm/disarm the next exact-ish alarm notification
   - automatically re-arm the following occurrence after each ring
   - start demo alarm mode immediately
5. Alarm screen
   - white-screen alarm UI
   - keep screen awake + brightness boost when alarm is active
   - open scanner panel with torch-enabled camera
   - validate only the currently expected QR code
   - advance through the routine until complete

## Important limitations

The current build now implements the product flow, live scanning, and exact-ish notification scheduling, but some hard mobile-device behaviors still need deeper Android work:

- local notifications are not the same as a guaranteed system alarm clock / exact alarm implementation
- exact-alarm / foreground-service permissions are now configured for Android builds, but the app still needs a true native alarm service and boot receiver before it can claim production alarm-clock reliability
- full background wake reliability across device vendors is not guaranteed yet
- the current “volume ramp” now drives bundled in-app alarm playback, but it is still not true system alarm-volume control
- the app uses a bundled looping tone today; a production user-selectable ringtone flow is not yet wired
- scanner torch is available while the camera is open, but a broader flashlight strategy may still require extra native work
- keep-awake helps prevent the alarm screen from sleeping while the app stays foregrounded, but it does not solve locked-screen wake or vendor battery-kill behavior by itself

See `docs/device-capabilities.md` for the Android-native follow-up work.

## Tech choices

- Expo
- React Native
- TypeScript
- AsyncStorage
- `react-native-qrcode-svg`
- `expo-camera`
- `expo-print`
- `expo-notifications`
- `expo-brightness`
- `expo-keep-awake`
- `expo-av`
- `qrcode`
- Vitest for logic tests

## Local commands

```bash
cd /home/polymad/projects/moverup-alarm
npm install
npm test
npm run typecheck
npm run start
```

## Repo

- GitHub: `https://github.com/polymad-bot/moverup-alarm`

## Next recommended slice

1. Implement the actual native Android alarm service + boot receiver that uses the new exact-alarm / foreground-service permissions.
2. Replace the current one-shot notification re-arming runtime with that native alarm/foreground-service strategy.
3. Add a real user-selectable alarm sound / ringtone strategy on top of the bundled looping playback engine.
4. Add stronger brightness / torch / wake-lock handling on a physical Android device.
5. Test on real hardware across locked-screen and battery-optimization scenarios.
