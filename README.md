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
- Alarm runtime screen with expected-step QR validation
- AsyncStorage persistence for the saved routine
- Unit-tested routine + QR validation logic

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
4. Schedule screen
   - store one alarm time
   - start demo alarm mode
5. Alarm screen
   - white-screen alarm UI
   - open scanner panel
   - validate only the currently expected QR code
   - advance through the routine until complete

## Important limitations

The current build implements the product flow and the validation logic, but some hard mobile-device behaviors are still not wired:

- real camera QR scanning is still represented by a payload input panel in the MVP UI
- flashlight auto-on is not yet implemented
- max brightness escalation is not yet implemented
- gradual device volume ramp is not yet implemented
- production-grade background alarm reliability is not yet implemented

See `docs/device-capabilities.md` for the Android-native follow-up work.

## Tech choices

- Expo
- React Native
- TypeScript
- AsyncStorage
- `react-native-qrcode-svg`
- `expo-print`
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

1. Replace manual QR payload entry with camera scanning.
2. Add real Android scheduling + background alarm behavior.
3. Add flashlight / brightness / sound-ramp native integrations.
4. Test on a physical Android device.
