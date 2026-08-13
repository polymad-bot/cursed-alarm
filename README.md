# MoverUp Alarm

MoverUp is an Android-first QR alarm clock. Each alarm continues ringing until the user scans a reusable printed QR code.

## Current flow

1. Choose a wake time, select repeat days, and configure 1–10 alarms.
2. Set each follow-up interval from 1–30 minutes.
3. Print four identical copies of the reusable QR code.
4. Scan one copy once to verify it.
5. Arm the alarm from the dashboard.
6. Scan any copy when an alarm rings; the next interval starts from that successful scan.

Changing the alarm count or intervals does not require reprinting because every alarm accepts the stable `MR:1` payload.
If the scanner is closed while native audio is ringing, reopening MoverUp restores the active alarm and scanner until a valid scan clears it.

## Android alarm behavior

The Expo config plugin in `plugins/withMoverUpAndroidAlarm.js` generates the native Android integration during prebuild. Android uses:

- `AlarmManager.setAlarmClock` for daily and follow-up alarms
- persisted scheduling and reboot/package-update restoration
- a foreground service with the phone’s configured default alarm tone
- wake-lock, full-screen notification, screen-on, and lock-screen presentation
- native flashlight activation followed by the scanner torch

Native playback continues while the phone is locked and stops only after a valid QR scan. Expo notifications remain a best-effort fallback outside the native Android path. Vendor battery restrictions can still affect behavior.

## Development

```powershell
npm install
npm test
npm run typecheck
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleDebug
```

Debug APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Standalone release APK:

```powershell
cd android
.\gradlew.bat assembleRelease
```

```text
android/app/build/outputs/apk/release/app-release.apk
```

Expo Go does not include the generated native alarm module, so locked-screen testing requires a native build on physical Android hardware.
