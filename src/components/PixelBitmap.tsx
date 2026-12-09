import React from "react";
import { View } from "react-native";
import { useColors } from "@/src/hooks/useColors";

type Run = { on: boolean; start: number; length: number };

// Lit pixels stay single runs (each is its own dot), unlit neighbours are merged
const toRuns = (row: boolean[]): Run[] => {
    const runs: Run[] = [];
    row.forEach((on, c) => {
        const last = runs[runs.length - 1];
        if (!on && last && !last.on) {
            last.length++;
        } else {
            runs.push({ on, start: c, length: 1 });
        }
    });
    return runs;
};

type Props = {
    // One string per row, "X" is a lit pixel and anything else an unlit one
    rows: string[];
    // Edge length of one pixel in px
    pixel?: number;
    // Unlit pixels add texture at large sizes but turn into noise when small
    showUnlit?: boolean;
    // Without a label the bitmap is decorative and hidden from screen readers
    accessibilityLabel?: string;
};

/** Draws a bitmap like the matrix: lit pixels in amber, unlit ones faintly visible. */
export default function PixelBitmap({ rows, pixel = 4, showUnlit = true, accessibilityLabel }: Props) {
    const { colors } = useColors();
    const gap = Math.max(1, Math.round(pixel / 4));

    const dot = (key: number, on: boolean) => (
        <View
            key={key}
            style={{
                width: pixel,
                height: pixel,
                borderRadius: pixel / 2,
                backgroundColor: on ? colors.primary : colors.outline,
            }}
        />
    );

    const a11y = accessibilityLabel
        ? { accessibilityRole: "image" as const, accessibilityLabel }
        : { "aria-hidden": true };

    return (
        <View {...a11y} style={{ gap }}>
            {rows.map((line, r) => {
                const row = [...line].map((c) => c === "X");
                return (
                    <View key={r} style={{ flexDirection: "row", gap }}>
                        {showUnlit
                            ? row.map((on, c) => dot(c, on))
                            : toRuns(row).map(({ on, start, length }) =>
                                // One spacer per run of unlit pixels instead of a transparent view each
                                on ? dot(start, true) : <View key={start} style={{ width: length * pixel + (length - 1) * gap }} />
                            )}
                    </View>
                );
            })}
        </View>
    );
}
