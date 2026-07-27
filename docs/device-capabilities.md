# Device capability notes

## Android native path

MoverUp generates its Android alarm integration from `plugins/withMoverUpAndroidAlarm.js` during Expo prebuild.

- Daily and relative follow-up alarms use `AlarmManager.setAlarmClock`.
- A receiver starts a foreground service, acquires a wake lock, posts a full-screen alarm notification, plays the phone’s configured default alarm tone, and enables the rear flashlight.
- Playback continues independently of React Native startup and stops after a valid QR scan.
- The triggered-alarm payload remains persisted until dismissal, allowing the correct scanner state to be restored after the activity or app process is closed.
- Scheduled alarms and pending follow-ups are persisted and restored after reboot or package replacement.
- The main activity and full-screen alarm activity request lock-screen visibility and screen-on behavior.
- Notification, exact-alarm, full-screen-intent, and camera permissions are required for the complete experience.

## App-level presentation

- `expo-camera` scans the shared QR payload and keeps the scanner torch enabled.
- `expo-brightness` requests full app brightness while the active scanner is visible.
- `expo-keep-awake` prevents the visible alarm flow from sleeping.
- Expo notifications provide best-effort fallback behavior when the native module is unavailable.

## Remaining limitations

Android vendors may impose battery-management restrictions beyond the standard APIs. Validate on physical hardware with the app foregrounded, backgrounded, screen off, device locked, after reboot, and under Doze. iOS remains a best-effort notification fallback and does not provide the same native wake guarantees.
