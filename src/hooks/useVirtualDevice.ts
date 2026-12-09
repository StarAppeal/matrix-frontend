import { useEffect, useState } from "react";
import { useIsFocused } from "expo-router";
import { Device, restService } from "@/src/services/RestService";

const RETRY_DELAY_MS = 5000;

/** All devices of the user: undefined while loading (also while a failed load is retried). */
export function useDevices() {
    const isFocused = useIsFocused();
    const [devices, setDevices] = useState<Device[] | undefined>(undefined);

    useEffect(() => {
        if (!isFocused) return;
        let cancelled = false;
        let retryTimer: ReturnType<typeof setTimeout> | null = null;

        const load = () => {
            restService.getDevices()
                .then((res) => {
                    if (cancelled) return;
                    if (res.ok) {
                        setDevices(res.data);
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

    return devices;
}

/** The user's virtual device: undefined while loading (also while a failed load is retried), null if there is none. */
export function useVirtualDevice() {
    const devices = useDevices();
    return devices === undefined ? undefined : (devices.find((d) => d.kind === "virtual") ?? null);
}
