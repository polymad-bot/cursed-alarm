import { useEffect, useRef, useState } from 'react';
import * as Brightness from 'expo-brightness';
import { Audio } from 'expo-av';

import { buildSnoozeRamp } from '../alarm/alarmExperience';

export function useAlarmPresentation(isActive: boolean) {
  const rampLevels = buildSnoozeRamp(5);
  const [volumeLevel, setVolumeLevel] = useState(rampLevels[0] ?? 0.25);
  const cleanupRef = useRef<null | (() => Promise<void>)>(null);

  useEffect(() => {
    if (!isActive) {
      setVolumeLevel(rampLevels[0] ?? 0.25);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const activate = async () => {
      let restoreBrightness: null | (() => Promise<void>) = null;

      try {
        const currentBrightness = await Brightness.getBrightnessAsync();
        await Brightness.requestPermissionsAsync();
        await Brightness.setBrightnessAsync(1);
        restoreBrightness = async () => {
          await Brightness.setBrightnessAsync(currentBrightness);
        };
      } catch {
        restoreBrightness = null;
      }

      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: false,
        });
      } catch {
        // best-effort only for MVP
      }

      if (!cancelled) {
        let rampIndex = 0;
        setVolumeLevel(rampLevels[rampIndex] ?? 1);
        timer = setInterval(() => {
          rampIndex = Math.min(rampIndex + 1, rampLevels.length - 1);
          setVolumeLevel(rampLevels[rampIndex] ?? 1);
        }, 2500);
      }

      cleanupRef.current = async () => {
        if (timer) {
          clearInterval(timer);
        }
        if (restoreBrightness) {
          await restoreBrightness();
        }
      };
    };

    void activate();

    return () => {
      cancelled = true;
      if (timer) {
        clearInterval(timer);
      }
      const cleanup = cleanupRef.current;
      cleanupRef.current = null;
      if (cleanup) {
        void cleanup();
      }
    };
  }, [isActive, rampLevels]);

  return {
    volumeLevel,
  };
}
