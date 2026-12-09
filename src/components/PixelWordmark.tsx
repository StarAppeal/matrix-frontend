import React from "react";
import PixelBitmap from "@/src/components/PixelBitmap";

// 5x7 glyphs (the I is 3 wide)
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
    "0": [".XXX.", "X...X", "X...X", "X...X", "X...X", "X...X", ".XXX."],
    "4": ["...X.", "..XX.", ".X.X.", "X..X.", "XXXXX", "...X.", "...X."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
};

const ROWS = 7;

// Joins the glyphs into one bitmap with a blank column between letters
const buildRows = (text: string): string[] =>
    Array.from({ length: ROWS }, (_, r) =>
        [...text.toUpperCase()].map((char) => (GLYPHS[char] ?? GLYPHS[" "])[r]).join(".")
    );

type Props = {
    text?: string;
    // Edge length of one pixel in px
    pixel?: number;
    showUnlit?: boolean;
    accessibilityLabel?: string;
};

export default function PixelWordmark({ text = "LED MATRIX", pixel = 4, showUnlit = true, accessibilityLabel }: Props) {
    return (
        <PixelBitmap
            rows={buildRows(text)}
            pixel={pixel}
            showUnlit={showUnlit}
            accessibilityLabel={accessibilityLabel ?? text}
        />
    );
}
