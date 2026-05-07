import { useEffect, useRef, useState } from 'react';
import * as Brightness from 'expo-brightness';
import { Audio } from 'expo-av';

export function useAlarmPresentation(isActive: boolean) {
  const [volumeLevel, setVolumeLevel] = useState(0.2);
  const cleanupRef = useRef<null | (() => Promise<void>)>(null);

  useEffect(() => {
    if (!isActive) {
      setVolumeLevel(0.2);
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
        timer = setInterval(() => {
          setVolumeLevel((current) => Math.min(1, Number((current + 0.1).toFixed(2))));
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
  }, [isActive]);

  return {
    volumeLevel,
  };
}
