import React, { useState } from "react";
import { View, Text } from "react-native";
import { useAuth } from "@/src/stores/authStore";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import ThemedCheckbox from "@/src/components/themed/ThemedCheckbox";
import { useMatrixStore } from "@/src/stores";
import { restService } from "@/src/services/RestService";
import { useTranslation } from "react-i18next";
import { MatrixState } from "@/src/model/User";
import { getFromStorage, MODE_BEFORE_IDLE_KEY, saveInStorage } from "@/src/utils/secureStorage";

export default function HomeScreen() {
    const authenticatedUser = useAuth((s) => s.authenticatedUser);
    const { t } = useTranslation();
    const globalMode = useMatrixStore(s => s.matrixState.global.mode);
    const setGlobalMode = useMatrixStore(s => s.setGlobalMode);

    const [isSaving, setIsSaving] = useState(false);

    const handleIdleToggle = async (val: boolean) => {
        setIsSaving(true);
        const previousMode = globalMode;

        try {
            let newMode: MatrixState['global']['mode'] = "idle";
            if (val) {
                // Persisted so turning energy saving off restores the mode even after a reload
                if (previousMode !== "idle") {
                    await saveInStorage(MODE_BEFORE_IDLE_KEY, previousMode);
                }
            } else {
                const savedMode = await getFromStorage(MODE_BEFORE_IDLE_KEY);
                newMode = savedMode && savedMode !== "idle" ? savedMode as MatrixState['global']['mode'] : "text";
            }

            setGlobalMode(newMode);
            const updatedState = useMatrixStore.getState().matrixState;
            const response = await restService.updateLastState(updatedState);
            if (!response.ok) {
                setGlobalMode(previousMode);
            }
        } catch (e) {
            console.error("Error while toggling idle", e);
            setGlobalMode(previousMode);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <ThemedBackground>
            <View className="flex-1 px-4 pt-4">
                <ThemedHeader subtitle={t('home.subtitle')}>
                    {t('home.welcome', { name: authenticatedUser?.name ? `, ${authenticatedUser.name}` : '' })}
                </ThemedHeader>

                <View className="bg-surface dark:bg-surface-dark rounded-2xl p-5 mt-6 border border-outline/10">
                    <Text className="text-left mb-3 font-bold text-base text-onSurface dark:text-onSurface-dark">
                        {t('home.quickSettings')}
                    </Text>
                    <ThemedCheckbox
                        label={isSaving ? t('home.saving') : t('home.energySaving')}
                        description={t('home.energySavingDescription')}
                        value={globalMode === "idle"}
                        onValueChange={handleIdleToggle}
                    />
                </View>

            </View>
        </ThemedBackground>
    );
}