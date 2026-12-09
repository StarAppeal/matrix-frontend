import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const isWeb = Platform.OS === "web";
// localStorage is missing during server rendering on web
const hasLocalStorage = () => typeof localStorage !== "undefined";

export const LANGUAGE_KEY = "language";
export const MODE_BEFORE_IDLE_KEY = "modeBeforeIdle";
// Per user, so a shared browser doesn't show someone else's drawing
export const pixelDraftKey = (uuid: string | undefined) => `pixelDraft:${uuid}`;

// Web: localStorage, native: SecureStore. Shape matches zustand's StateStorage.
export const storage = {
    getItem: async (key: string): Promise<string | null> => {
        if (isWeb) {
            return hasLocalStorage() ? localStorage.getItem(key) : null;
        }
        return await SecureStore.getItemAsync(key);
    },
    setItem: async (key: string, value: string): Promise<void> => {
        if (isWeb) {
            if (hasLocalStorage()) localStorage.setItem(key, value);
            return;
        }
        await SecureStore.setItemAsync(key, value);
    },
    removeItem: async (key: string): Promise<void> => {
        if (isWeb) {
            if (hasLocalStorage()) localStorage.removeItem(key);
            return;
        }
        await SecureStore.deleteItemAsync(key);
    },
};
