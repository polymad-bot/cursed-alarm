import { useEffect, useMemo, useRef, useState } from "react";
import * as Brightness from "expo-brightness";
import { Audio } from "expo-av";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import { buildAlarmPlaybackPlan } from "../alarm/alarmPlaybackPlan";
import { buildAlarmWakePlan } from "./alarmWakePlan";

const SOUND_ASSETS: Record<string, number> = {
    "Classic alarm": require("../../../assets/alarm-classic.wav"),
    Gentle: require("../../../assets/alarm-gentle.wav"),
    Birds: require("../../../assets/birds-singing.wav"),
};
const FALLBACK_ASSET: number = require("../../../assets/alarm-classic.wav");

export function useAlarmPresentation(isActive: boolean, soundName: string) {
    const playbackPlan = useMemo(() => buildAlarmPlaybackPlan(), []);
    const wakePlan = useMemo(() => buildAlarmWakePlan(), []);
    const rampLevels = playbackPlan.rampLevels;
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
            let sound: Audio.Sound | null = null;
            let keepAwakeActive = false;

            if (wakePlan.keepScreenAwake) {
                try {
                    await activateKeepAwakeAsync(wakePlan.keepAwakeTag);
                    keepAwakeActive = true;
                } catch {
                    keepAwakeActive = false;
                }
            }

            try {
                const currentBrightness = await Brightness.getBrightnessAsync();
                await Brightness.requestPermissionsAsync();
                await Brightness.setBrightnessAsync(wakePlan.targetBrightness);
                restoreBrightness = async () => {
                    await Brightness.setBrightnessAsync(currentBrightness);
                };
            } catch {
                restoreBrightness = null;
            }

            try {
                await Audio.setAudioModeAsync({
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: true,
                    shouldDuckAndroid: false,
                });

                sound = new Audio.Sound();
                await sound.loadAsync(SOUND_ASSETS[soundName] ?? FALLBACK_ASSET, {
                    shouldPlay: true,
                    isLooping: playbackPlan.shouldLoop,
                    volume: rampLevels[0] ?? 1,
                });
            } catch {
                sound = null;
            }

            if (!cancelled) {
                let rampIndex = 0;
                setVolumeLevel(rampLevels[rampIndex] ?? 1);
                timer = setInterval(() => {
                    rampIndex = Math.min(rampIndex + 1, rampLevels.length - 1);
                    const nextVolume = rampLevels[rampIndex] ?? 1;
                    setVolumeLevel(nextVolume);
                    if (sound) {
                        void sound.setVolumeAsync(nextVolume);
                    }
                }, playbackPlan.tickMs);
            }

            cleanupRef.current = async () => {
                if (timer) {
                    clearInterval(timer);
                }
                if (sound) {
                    try {
                        await sound.stopAsync();
                    } catch {
                        // ignore cleanup playback errors
                    }
                    try {
                        await sound.unloadAsync();
                    } catch {
                        // ignore cleanup playback errors
                    }
                }
                if (restoreBrightness) {
                    await restoreBrightness();
                }
                if (keepAwakeActive) {
                    try {
                        await deactivateKeepAwake(wakePlan.keepAwakeTag);
                    } catch {
                        // ignore keep-awake cleanup errors
                    }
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
    }, [isActive, soundName, playbackPlan.tickMs, rampLevels, wakePlan]);

    return {
        volumeLevel,
    };
}
