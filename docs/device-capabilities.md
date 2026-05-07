# Device capability notes for MoverUp Alarm

## Current implementation status

Implemented in the current Expo MVP:
- Routine setup with editable predefined steps
- Custom steps up to 6 total
- Per-step delay, emoji/icon, and QR label text
- Printable QR/PDF generation via `expo-print`
- First-step activation gate
- Runtime step validation using QR payloads
- One routine only
- AsyncStorage persistence for the routine config
- Real QR camera scanning via `expo-camera`
- Exact-ish next-occurrence scheduling with an Android-native exact-alarm path when available, plus Expo notification fallback elsewhere
- Android exact-alarm / wake-lock / boot / foreground-service permission groundwork via an Expo config plugin
- Native Android boot receiver + foreground-service handoff generated during Expo prebuild
- Alarm-screen brightness boost via `expo-brightness`
- Keep-awake lock while alarm mode is active via `expo-keep-awake`
- Bundled looping alarm tone playback with in-app volume ramp via `expo-av`
- Torch-enabled camera scanner while alarm scanning is open

## What is now partially implemented

### 1. Real camera QR scanning
Status: implemented for activation and alarm validation.

Notes:
- Live camera scanning is wired through `expo-camera`.
- Manual payload entry remains in the UI as a debugging fallback.

### 2. Flashlight / torch
Status: partially implemented.

Notes:
- The scanner uses camera torch when the live scanner is open.
- A broader “force flashlight on for the full alarm screen” behavior may still need native Android work depending on UX requirements.

### 3. Max brightness + screen-awake alarm mode
Status: partially implemented.

Notes:
- Alarm mode requests full app brightness via `expo-brightness` and restores it on cleanup when possible.
- Alarm mode also requests a foreground keep-awake lock via `expo-keep-awake` so the active alarm screen does not go to sleep while the app stays open.
- This is app-level wake behavior, not a guarantee of full system-level control or locked-screen wake on every device.

### 4. Exact-ish alarm scheduling
Status: partially implemented, with a native Android exact-alarm path now in place.

Notes:
- Android can now use a generated native module that schedules exact alarms through `AlarmManager` when `canScheduleExactAlarms()` is available.
- The native path persists the scheduled routine, re-arms the following occurrence after each ring, and restores the alarm after reboot or package replacement.
- When a native exact alarm fires, a generated Android foreground service posts the active alarm notification and can relaunch the app so the JS alarm runtime resumes.
- iOS and unsupported Android cases still fall back to Expo local notifications.
- The alarm audio itself still starts inside the JS alarm screen after the app is foregrounded; it is not a full native playback engine yet.

## Still limited / not production-ready yet

### 5. Bundled alarm audio playback
Status: partially implemented.

Notes:
- Alarm mode now starts a bundled looping `.wav` tone through `expo-av`.
- The in-app volume follows the shared ramp plan used by the UI state.
- This is still not a user-selectable ringtone picker or true system alarm-channel volume strategy.

### 6. True background alarm reliability
Still limited.

Reason:
- Local notifications are not a complete substitute for exact alarms, wake locks, foreground services, and vendor-specific battery-management handling.

Recommended path:
- Android native scheduling / foreground service strategy
- verify behavior across locked screen, battery optimization, and app process death

### 7. Gradual device volume ramp
Still limited.

Reason:
- OS-level media/alarm volume control is platform-sensitive and often restricted from JS-only apps.
- Current MVP now ramps bundled in-app playback volume, but still does not control the true system alarm/media volume.

Recommended path:
- native Android implementation focused on alarm audio channel
- add a packaged alarm sound asset and looping playback engine
- fallback to in-app audio amplitude ramp if full system control is unavailable

## Product recommendation

Ship Android-only first.

This product concept depends on strong device control, and Android is the realistic first target for:
- wake-lock style behavior
- torch / brightness control
- background alarm reliability
- stricter dismissal flow

## Safety note

The uninstall fallback is part of the product design. Keep the warning prominent in setup because losing the QR sheet can otherwise lock the user into a very bad experience.
