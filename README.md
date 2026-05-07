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
- Exact-ish next-occurrence scheduling with an Android-native exact-alarm path when available, plus Expo notification fallback elsewhere
- Android build-time exact-alarm / foreground-service permission groundwork via a local Expo config plugin
- Native Android boot receiver + foreground-service handoff for exact alarms generated during Expo prebuild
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
   - arm/disarm the routine through the Android native exact-alarm path when available
   - fall back to Expo one-shot notification scheduling when native exact alarms are unavailable
   - automatically keep the next occurrence armed after each ring
   - start demo alarm mode immediately
5. Alarm screen
   - white-screen alarm UI
   - keep screen awake + brightness boost when alarm is active
   - open scanner panel with torch-enabled camera
   - validate only the currently expected QR code
   - advance through the routine until complete

## Important limitations

The current build now implements the product flow, live scanning, and a first Android native exact-alarm path, but some hard mobile-device behaviors still need deeper Android work:

- Android native exact alarms now persist one scheduled routine, reschedule the next occurrence after each ring, restore after reboot/package replace, and hand off to a foreground service notification that can reopen the app
- this is still not the same as a fully hardened production alarm-clock implementation across all Android vendors and locked-screen states
- full background wake reliability across device vendors is not guaranteed yet
- the current foreground service still hands alarm playback back to the JS alarm screen; it is not yet a full native ringtone / audio engine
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

1. Move alarm audio playback from the JS alarm screen into the native Android foreground service so ringing survives app-start latency better.
2. Add a real user-selectable alarm sound / ringtone strategy on top of the bundled looping playback engine.
3. Add stronger brightness / torch / wake-lock handling on a physical Android device.
4. Test on real hardware across locked-screen and battery-optimization scenarios.
5. Consider exposing native exact-alarm settings guidance when `AlarmManager.canScheduleExactAlarms()` is false.
