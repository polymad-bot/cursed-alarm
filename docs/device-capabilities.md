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

## Still limited / mocked in JS-only MVP

### 1. Real camera QR scanning
Current app accepts pasted/scanned payload text in the MVP UI.

Recommended next step:
- integrate `expo-camera` or another QR scanner package
- route the scanned barcode text into the same validation functions already implemented

### 2. Flashlight auto-on
This is not currently wired.

Android-first options:
- custom dev client / native module
- Expo-compatible torch control path if available for the chosen scanner library

### 3. Max brightness on alarm
This is not currently wired.

Recommended path:
- evaluate Expo brightness support or native Android bridge
- request permission where needed
- raise brightness on alarm open and restore on dismiss

### 4. Gradual device volume ramp
This is not currently wired.

Reason:
- OS-level media/alarm volume control is platform-sensitive and often restricted from JS-only apps.

Recommended path:
- native Android implementation focused on alarm audio channel
- fallback to in-app audio amplitude ramp if full system control is unavailable

### 5. True background alarm reliability
The current app supports the routine model and demo alarm flow, but not production-grade scheduled alarms that survive all device states.

Recommended path:
- Android native scheduling / foreground service strategy
- verify behavior across locked screen, battery optimization, and app process death

## Product recommendation

Ship Android-only first.

This product concept depends on strong device control, and Android is the realistic first target for:
- wake-lock style behavior
- torch / brightness control
- background alarm reliability
- stricter dismissal flow

## Safety note

The uninstall fallback is part of the product design. Keep the warning prominent in setup because losing the QR sheet can otherwise lock the user into a very bad experience.
