import React from "react";
import { useIsFocused } from "expo-router";
import { useTranslation } from "react-i18next";
import MatrixFrame from "@/src/components/MatrixFrame";
import { useDemoFrames } from "@/src/hooks/useDemoFrames";

/** A recorded loop instead of a live session, so the public page costs no preview capacity. */
export default function DemoMatrix({ className }: { className?: string }) {
    const { t } = useTranslation();
    const { source, status, hasFrame } = useDemoFrames(useIsFocused());

    return (
        <MatrixFrame
            source={source}
            status={status}
            hasFrame={hasFrame}
            accessibilityLabel={t("landing.demoLabel")}
            className={className}
        />
    );
}
