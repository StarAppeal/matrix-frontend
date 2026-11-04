import React from "react";
import { Text, View } from "react-native";
import { useIsFocused } from "expo-router";
import { useTranslation } from "react-i18next";
import MatrixFrame from "@/src/components/MatrixFrame";
import { useSidecarFrames } from "@/src/hooks/useSidecarFrames";
import { useMatrixStore } from "@/src/stores";

interface Props {
    deviceId: string;
    onPress?: () => void;
    className?: string;
    bezel?: boolean;
    showBadge?: boolean;
}

export function LiveBadge() {
    const { t } = useTranslation();
    return (
        <View className="flex-row items-center gap-1.5 bg-black/50 px-2 py-1 rounded-full border border-white/10">
            <View className="w-1.5 h-1.5 rounded-full bg-red-500" />
            <Text className="text-[10px] font-mono text-white/80">{t('live.badge')}</Text>
        </View>
    );
}

/** What the virtual device shows right now, pushed by the backend like to real hardware. */
export default function LiveMatrix({ deviceId, onPress, className, bezel, showBadge = true }: Props) {
    const { t } = useTranslation();
    const isFocused = useIsFocused();
    const { status, hasFrame, source } = useSidecarFrames({ device: deviceId, enabled: isFocused });
    const brightness = useMatrixStore(s => s.matrixState.global.brightness);

    return (
        <MatrixFrame
            source={source}
            status={status}
            hasFrame={hasFrame}
            onPress={onPress}
            accessibilityLabel={t('live.open')}
            className={className}
            bezel={bezel}
            brightness={brightness}
            badge={showBadge ? <LiveBadge /> : undefined}
        />
    );
}
