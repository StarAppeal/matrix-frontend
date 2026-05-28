import React, { useEffect } from "react";
import { Slot } from "expo-router";
import * as Updates from "expo-updates";

export default function App() {
    const checkForUpdates = async () => {
        try {
            const update = await Updates.checkForUpdateAsync();
            if (update.isAvailable) {
                console.log("Update available. Downloading...");
                await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
            } else {
                console.log("No updates available.");
            }
        } catch (e) {
            console.error("Error checking for updates:", e);
        }
    };

    useEffect(() => {
        checkForUpdates();
    }, []);

    return <Slot />;
}
