import React from "react";
import { View } from "react-native";
import { useColors } from "@/src/hooks/useColors";

// 5x7 glyphs (the I is 3 wide), drawn like the matrix: lit pixels in amber, unlit ones faintly visible
const GLYPHS: Record<string, string[]> = {
    L: ["X....", "X....", "X....", "X....", "X....", "X....", "XXXXX"],
    E: ["XXXXX", "X....", "X....", "XXXX.", "X....", "X....", "XXXXX"],
    D: ["XXXX.", "X...X", "X...X", "X...X", "X...X", "X...X", "XXXX."],
    M: ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"],
    A: [".XXX.", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"],
    T: ["XXXXX", "..X..", "..X..", "..X..", "..X..", "..X..", "..X.."],
    R: ["XXXX.", "X...X", "X...X", "XXXX.", "X.X..", "X..X.", "X...X"],
    I: ["XXX", ".X.", ".X.", ".X.", ".X.", ".X.", "XXX"],
    X: ["X...X", "X...X", ".X.X.", "..X..", ".X.X.", "X...X", "X...X"],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
};

const ROWS = 7;

// Joins the glyphs into one bitmap with a blank column between letters
const buildBitmap = (text: string): boolean[][] => {
    const rows: boolean[][] = Array.from({ length: ROWS }, () => []);
    [...text.toUpperCase()].forEach((char, i) => {
        const glyph = GLYPHS[char] ?? GLYPHS[" "];
        glyph.forEach((line, r) => {
            if (i > 0) rows[r].push(false);
            rows[r].push(...[...line].map((c) => c === "X"));
        });
    });
    return rows;
};

type Props = {
    text?: string;
    // Edge length of one pixel in px
    pixel?: number;
    // Unlit pixels add texture at large sizes but turn into noise when small
    showUnlit?: boolean;
    accessibilityLabel?: string;
};

export default function PixelWordmark({ text = "LED MATRIX", pixel = 4, showUnlit = true, accessibilityLabel }: Props) {
    const { colors } = useColors();
    const bitmap = buildBitmap(text);
    const gap = Math.max(1, Math.round(pixel / 4));

    return (
        <View accessibilityRole="image" accessibilityLabel={accessibilityLabel ?? text} style={{ gap }}>
            {bitmap.map((row, r) => (
                <View key={r} style={{ flexDirection: "row", gap }}>
                    {row.map((on, c) => (
                        <View
                            key={c}
                            style={{
                                width: pixel,
                                height: pixel,
                                borderRadius: pixel / 2,
                                backgroundColor: on ? colors.primary : showUnlit ? colors.outline : "transparent",
                            }}
                        />
                    ))}
                </View>
            ))}
        </View>
    );
}
