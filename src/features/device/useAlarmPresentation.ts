import { useEffect, useMemo } from "react";
import * as Brightness from "expo-brightness";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import { buildAlarmWakePlan } from "./alarmWakePlan";

export function useAlarmPresentation(isActive: boolean) {
    const wakePlan = useMemo(() => buildAlarmWakePlan(), []);

    useEffect(() => {
        if (!isActive) return;

        let restoreBrightness: null | (() => Promise<void>) = null;
        let keepAwakeActive = false;

        const activate = async () => {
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
                await Brightness.setBrightnessAsync(wakePlan.targetBrightness);
                restoreBrightness = async () => {
                    await Brightness.setBrightnessAsync(currentBrightness);
                };
            } catch {
                restoreBrightness = null;
            }
        };

        void activate();

        return () => {
            if (restoreBrightness) {
                void restoreBrightness();
            }
            if (keepAwakeActive) {
                void deactivateKeepAwake(wakePlan.keepAwakeTag);
            }
        };
    }, [isActive, wakePlan]);
}
