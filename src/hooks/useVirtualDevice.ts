import { useEffect, useState } from "react";
import { useIsFocused } from "expo-router";
import { Device, restService } from "@/src/services/RestService";

const RETRY_DELAY_MS = 5000;

/** The user's virtual device: undefined while loading (also while a failed load is retried), null if there is none. */
export function useVirtualDevice() {
    const isFocused = useIsFocused();
    const [device, setDevice] = useState<Device | null | undefined>(undefined);

    useEffect(() => {
        if (!isFocused) return;
        let cancelled = false;
        let retryTimer: ReturnType<typeof setTimeout> | null = null;

        const load = () => {
            restService.getDevices()
                .then((res) => {
                    if (cancelled) return;
                    if (res.ok) {
                        setDevice(res.data.find((d) => d.kind === "virtual") ?? null);
                    } else if (!res.data.status || res.data.status >= 500) {
                        retryTimer = setTimeout(load, RETRY_DELAY_MS);
                    }
                })
                .catch((e) => {
                    console.error("Failed to load devices", e);
                    if (!cancelled) retryTimer = setTimeout(load, RETRY_DELAY_MS);
                });
        };
        load();

        return () => {
            cancelled = true;
            if (retryTimer) clearTimeout(retryTimer);
        };
    }, [isFocused]);

    return device;
}
