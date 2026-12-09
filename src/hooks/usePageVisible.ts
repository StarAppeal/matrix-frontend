import { useEffect, useState } from "react";
import { Platform } from "react-native";

export function usePageVisible() {
    const [visible, setVisible] = useState(
        Platform.OS !== "web" || typeof document === "undefined" || document.visibilityState === "visible"
    );
    useEffect(() => {
        if (Platform.OS !== "web" || typeof document === "undefined") return;
        const update = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", update);
        return () => document.removeEventListener("visibilitychange", update);
    }, []);
    return visible;
}
