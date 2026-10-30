import React, { ReactNode } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedHeader from "@/src/components/themed/ThemedHeader";
import SaveToMatrixButton from "@/src/components/SaveToMatrixButton";
import Banner from "@/src/components/Banner";
import Card from "@/src/components/Card";
import MatrixPreview, { AdditionalInitialPayload } from "@/src/components/MatrixPreview";
import { useColors } from "@/src/hooks/useColors";
import { MatrixState } from "@/src/model/User";

// Same breakpoint as Tailwind's `md`
const WIDE_BREAKPOINT = 768;

interface ModeScreenLayoutProps {
    mode: MatrixState['global']['mode'];
    title: string;
    subtitle: string;
    additionalPayload?: AdditionalInitialPayload[];
    hidePreview?: boolean;
    disableSave?: boolean;
    warningText?: string;
    additionalBinaryPayload?: ArrayBuffer | null;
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
    children
}: ModeScreenLayoutProps) {
    const { colors } = useColors();
    const { t } = useTranslation();
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isWide = width >= WIDE_BREAKPOINT;

    // Opened directly via URL there is nothing to go back to
    const goBack = () => (router.canGoBack() ? router.back() : router.replace("/modes"));

    const saveButton = <SaveToMatrixButton mode={mode} disabled={disableSave} />;

    return (
        <ThemedBackground>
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
                                <MatrixPreview
                                    mode={mode}
                                    additionalPayload={additionalPayload}
                                    additionalBinaryPayload={additionalBinaryPayload}
                                />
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
