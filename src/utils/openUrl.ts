import { Linking, Platform } from "react-native";

// Linking on web opens every URL in a new tab, which leaves an empty tab behind for mailto:
export function openMailto(url: string) {
    if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = url;
        return;
    }
    Linking.openURL(url).catch(() => {});
}

export function openExternal(url: string) {
    Linking.openURL(url).catch(() => {});
}
