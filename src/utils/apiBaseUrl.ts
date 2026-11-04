import { Platform } from "react-native";

// EXPO_PUBLIC_API_URL may be relative on web; examples shown to the user need an absolute URL
export const apiBaseUrl = () => {
    const configured = process.env.EXPO_PUBLIC_API_URL ?? "";
    try {
        const origin = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : undefined;
        return new URL(configured, origin).href.replace(/\/$/, "");
    } catch {
        return configured;
    }
};
