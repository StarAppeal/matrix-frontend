import React, { ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import PageTitle from "@/src/components/PageTitle";
import SaveToMatrixButton, { useSaveToMatrix } from "@/src/components/SaveToMatrixButton";
import Banner from "@/src/components/Banner";
import Card from "@/src/components/Card";
import MatrixPreview, { AdditionalInitialPayload } from "@/src/components/MatrixPreview";
import LiveMatrix from "@/src/components/LiveMatrix";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import { useDevices } from "@/src/hooks/useVirtualDevice";
import { useMatrixStore } from "@/src/stores";
import { useColors } from "@/src/hooks/useColors";
import { useIsWide } from "@/src/hooks/useIsWide";
import { MatrixState } from "@/src/model/User";
import { ApiResponse, Device } from "@/src/services/RestService";
import type { TFunction } from "i18next";

// "Saved" alone leaves open whether anything shows it
function savedMessage(t: TFunction, devices: Device[] | undefined): string {
    if (!devices) return t('common.saved');
    if (devices.length === 0) return t('common.savedNoDevice');
    if (devices.some((d) => d.kind === "virtual" || d.online)) return t('common.sentToMatrix');
    return t('common.savedOffline');
}

interface ModeScreenLayoutProps {
    mode: MatrixState['global']['mode'];
    title: string;
    subtitle: string;
    additionalPayload?: AdditionalInitialPayload[];
    hidePreview?: boolean;
    disableSave?: boolean;
    warningText?: string;
    additionalBinaryPayload?: ArrayBuffer | null;
    // Replaces sending the whole matrix state, for modes whose content is not part of it
    onSave?: () => Promise<ApiResponse<unknown>>;
    // Writes local input to the store before the state is sent
    beforeSave?: () => void;
    children?: ReactNode;
}

export default function ModeScreenLayout({
    mode,
    title,
    subtitle,
    additionalPayload,
    hidePreview = false,
    disableSave = false,
    warningText,
    additionalBinaryPayload,
    onSave,
    beforeSave,
    children
}: ModeScreenLayoutProps) {
    const { colors } = useColors();
    const { t } = useTranslation();
    const router = useRouter();
    const isWide = useIsWide();

    // Opened directly via URL there is nothing to go back to
    const goBack = () => (router.canGoBack() ? router.back() : router.replace("/modes"));

    const devices = useDevices();
    const virtualDevice = devices?.find((d) => d.kind === "virtual");
    const [view, setView] = useState<"draft" | "live">("draft");

    // Saving shows what arrived on the matrix; editing again goes back to the draft
    const saveToMatrix = useSaveToMatrix(mode, onSave, () => setView("live"), savedMessage(t, devices));
    const saveState = beforeSave
        ? { ...saveToMatrix, save: () => { beforeSave(); return saveToMatrix.save(); } }
        : saveToMatrix;

    const modeConfig = useMatrixStore((s) => s.matrixState[mode as keyof typeof s.matrixState]);
    const draftInputs = useRef({ modeConfig, additionalPayload, additionalBinaryPayload });
    useEffect(() => {
        const previous = draftInputs.current;
        draftInputs.current = { modeConfig, additionalPayload, additionalBinaryPayload };
        if (
            previous.modeConfig !== modeConfig
            || previous.additionalPayload !== additionalPayload
            || previous.additionalBinaryPayload !== additionalBinaryPayload
        ) {
            setView("draft");
        }
    }, [modeConfig, additionalPayload, additionalBinaryPayload]);

    const showLive = view === "live" && !!virtualDevice;
    const saveButton = <SaveToMatrixButton state={saveState} disabled={disableSave} />;

    return (
        <ThemedBackground>
            <PageTitle title={title} />
            <ScrollView
                className="flex-1 w-full"
                contentContainerStyle={{ alignItems: 'center', paddingBottom: 32 }}
                keyboardShouldPersistTaps="handled"
            >
                <View className="w-full max-w-5xl px-4 pt-4 gap-4">
                    <Pressable
                        onPress={goBack}
                        accessibilityRole="link"
                        className="flex-row items-center gap-1 self-start py-1 -ml-1 hover:opacity-70 active:opacity-60"
                    >
                        <Feather name="chevron-left" size={18} color={colors.muted} />
                        <Text className="text-sm font-medium text-muted dark:text-muted-dark">
                            {t('tabs.modes')}
                        </Text>
                    </Pressable>

                    <ThemedHeader subtitle={subtitle}>{title}</ThemedHeader>

                    {warningText ? <Banner variant="warning" message={warningText} /> : null}

                    <View className="flex-col md:flex-row md:items-start gap-6">
                        {!hidePreview && (
                            <View className="md:flex-1 items-center">
                                {virtualDevice ? (
                                    <ThemedSegmentedButtons
                                        value={view}
                                        onValueChange={setView}
                                        className="max-w-xs mb-0"
                                        options={{ draft: t('live.draft'), live: t('live.live') }}
                                    />
                                ) : null}
                                {showLive ? (
                                    <View className="my-4">
                                        <LiveMatrix deviceId={virtualDevice.id} />
                                    </View>
                                ) : (
                                    <MatrixPreview
                                        mode={mode}
                                        additionalPayload={additionalPayload}
                                        additionalBinaryPayload={additionalBinaryPayload}
                                    />
                                )}
                            </View>
                        )}

                        <View className={hidePreview ? "w-full max-w-xl" : "md:flex-1"}>
                            <Card>
                                <View className="gap-6">
                                    {children}
                                </View>
                                {isWide ? saveButton : null}
                            </Card>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* Phones: a fixed bar below the content instead of a button floating over it */}
            {!isWide ? (
                <View className="px-4 pt-1 pb-2 border-t border-outline dark:border-outline-dark bg-surface dark:bg-surface-dark">
                    {saveButton}
                </View>
            ) : null}
        </ThemedBackground>
    );
}
