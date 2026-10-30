import React, { useState } from "react";
import { useAuth } from "@/src/stores/authStore";
import Screen from "@/src/components/Screen";
import SwitchRow from "@/src/components/SwitchRow";
import Card from "@/src/components/Card";
import { useMatrixStore } from "@/src/stores";
import { restService } from "@/src/services/RestService";
import { useTranslation } from "react-i18next";
import { MatrixState } from "@/src/model/User";
import { MODE_BEFORE_IDLE_KEY, storage } from "@/src/utils/secureStorage";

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
                    await storage.setItem(MODE_BEFORE_IDLE_KEY, previousMode);
                }
            } else {
                const savedMode = await storage.getItem(MODE_BEFORE_IDLE_KEY);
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
        <Screen title={t('home.welcome', { name: authenticatedUser?.name ? `, ${authenticatedUser.name}` : '' })}>
            <Card title={t('home.quickSettings')}>
                <SwitchRow
                    label={t('home.energySaving')}
                    description={isSaving ? t('home.saving') : t('home.energySavingDescription')}
                    value={globalMode === "idle"}
                    onValueChange={handleIdleToggle}
                    disabled={isSaving}
                />
            </Card>
        </Screen>
    );
}