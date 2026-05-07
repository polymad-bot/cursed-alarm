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
- Daily repeating local notification scheduling via `expo-notifications`
- Alarm-screen brightness boost via `expo-brightness`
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

### 3. Max brightness on alarm
Status: partially implemented.

Notes:
- Alarm mode requests full app brightness via `expo-brightness` and restores it on cleanup when possible.
- This is app-level brightness behavior, not a guarantee of full system-level control on every device.

### 4. Daily alarm scheduling
Status: partially implemented.

Notes:
- The app can arm a repeating daily local notification.
- Notification receipt/response can start the in-app alarm flow.
- This is useful for MVP testing, but it is not yet equivalent to a production-grade exact alarm clock.

## Still limited / not production-ready yet

### 5. True background alarm reliability
Still limited.

Reason:
- Local notifications are not a complete substitute for exact alarms, wake locks, foreground services, and vendor-specific battery-management handling.

Recommended path:
- Android native scheduling / foreground service strategy
- verify behavior across locked screen, battery optimization, and app process death

### 6. Gradual device volume ramp
Still limited.

Reason:
- OS-level media/alarm volume control is platform-sensitive and often restricted from JS-only apps.
- Current MVP only models a ramp state in the UI and prepares audio mode best-effort.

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
