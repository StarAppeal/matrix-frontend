import { Platform } from "react-native";
import { storage } from "@/src/utils/secureStorage";
import { hasOperatorPlaceholders } from "@/src/legal/operator";

export const GUEST_API_KEY = "guestApiKey";
export const GUEST_TOUR_DONE_KEY = "guestTourDone";

// The demo is public, so it stays off until the imprint names a real operator and address
export const isGuestAccessEnabled = () => process.env.EXPO_PUBLIC_GUEST_ACCESS === "true" && !hasOperatorPlaceholders();

// Web keeps the demo key per tab (sessionStorage); native uses SecureStore
const hasSessionStorage = () => Platform.OS === "web" && typeof sessionStorage !== "undefined";

export const guestKeyStorage = {
    get: async (): Promise<string | null> => {
        if (Platform.OS === "web") return hasSessionStorage() ? sessionStorage.getItem(GUEST_API_KEY) : null;
        return storage.getItem(GUEST_API_KEY);
    },
    set: async (key: string): Promise<void> => {
        if (Platform.OS === "web") {
            if (hasSessionStorage()) sessionStorage.setItem(GUEST_API_KEY, key);
            return;
        }
        await storage.setItem(GUEST_API_KEY, key);
    },
    clear: async (): Promise<void> => {
        if (Platform.OS === "web") {
            if (hasSessionStorage()) sessionStorage.removeItem(GUEST_API_KEY);
            return;
        }
        await storage.removeItem(GUEST_API_KEY);
    },
};

export function hoursLeft(expiresAt: string | undefined, now = Date.now()): number {
    if (!expiresAt) return 0;
    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / (60 * 60 * 1000)));
}
