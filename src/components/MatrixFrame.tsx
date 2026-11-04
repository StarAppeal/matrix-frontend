import React, { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import LedMatrixCanvas from "@/src/components/LedMatrixCanvas";
import { FrameSource, SidecarStatus } from "@/src/hooks/useSidecarFrames";

interface Props {
    source: FrameSource;
    status: SidecarStatus;
    hasFrame: boolean;
    onPress?: () => void;
    accessibilityLabel?: string;
    className?: string;
    /** Rendered in the top right corner once a frame is shown. */
    badge?: ReactNode;
    bezel?: boolean;
    brightness?: number;
}

/** The matrix with its housing, plus the connecting / busy / unavailable states. */
export default function MatrixFrame({
    source,
    status,
    hasFrame,
    onPress,
    accessibilityLabel,
    className = "w-64 h-64 md:w-80 md:h-80",
    badge,
    bezel = true,
    brightness,
}: Props) {
    const { t } = useTranslation();

    const notice = status === "unavailable"
        ? { icon: "alert-triangle" as const, text: t('preview.unavailable') }
        : status === "busy"
            ? { icon: "clock" as const, text: t('live.busy') }
            : null;

    return (
        <Pressable
            onPress={hasFrame ? onPress : undefined}
            disabled={!onPress}
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={accessibilityLabel}
            className={`${className} bg-black items-center justify-center overflow-hidden relative ${bezel ? 'rounded-2xl border-[12px] border-[#292524] dark:border-[#1C1917] shadow-2xl' : ''}`}
            style={bezel ? { elevation: 15 } : undefined}
        >
            <View className="absolute inset-0" style={{ opacity: hasFrame ? 1 : 0 }}>
                <LedMatrixCanvas source={source} brightness={brightness} />
            </View>

            {!hasFrame && notice ? (
                <View className="items-center px-4">
                    <Feather name={notice.icon} size={32} color="#A8A29E" />
                    <Text className="text-stone-400 mt-4 text-center text-xs font-mono">{notice.text}</Text>
                </View>
            ) : null}

            {!hasFrame && !notice ? (
                <View className="items-center px-4">
                    <ActivityIndicator size="large" color="#A8A29E" />
                    <Text className="text-stone-400 mt-4 text-center text-xs font-mono">
                        {t('preview.connecting')}
                    </Text>
                </View>
            ) : null}

            {hasFrame && badge ? <View className="absolute top-3 right-3">{badge}</View> : null}
        </Pressable>
    );
}
