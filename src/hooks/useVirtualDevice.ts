import { useEffect, useState } from "react";
import { useIsFocused } from "expo-router";
import { Device, restService } from "@/src/services/RestService";

/** The user's virtual device: undefined while loading, null if there is none. */
export function useVirtualDevice() {
    const isFocused = useIsFocused();
    const [device, setDevice] = useState<Device | null | undefined>(undefined);

    useEffect(() => {
        if (!isFocused) return;
        let cancelled = false;
        restService.getDevices()
            .then((res) => {
                if (!cancelled && res.ok) setDevice(res.data.find((d) => d.kind === "virtual") ?? null);
            })
            .catch((e) => console.error("Failed to load devices", e));
        return () => {
            cancelled = true;
        };
    }, [isFocused]);

    return device;
}
