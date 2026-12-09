// Same limit as the backend (MAX_TEXT_LENGTH)
export const MAX_TEXT_LENGTH = 1000;

// Latin-1 characters that are missing in at least one of the controller fonts (controller/fonts/tamzen/*.bdf)
const MISSING_LATIN1 = new Set([167, 168, 170, 172, 174, 175, 177, 178, 179, 180, 181, 182, 183, 185, 186, 188, 189, 190]);

function isSupported(codePoint: number): boolean {
    if (codePoint >= 32 && codePoint <= 126) return true;
    return codePoint >= 160 && codePoint <= 255 && !MISSING_LATIN1.has(codePoint);
}

function graphemes(text: string): string[] {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
        return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
    }
    return Array.from(text);
}

/** Characters the matrix fonts cannot draw (the controller shows a blank instead), each listed once. */
export function unsupportedCharacters(text: string): string[] {
    const found = new Set<string>();
    for (const grapheme of graphemes(text)) {
        if (Array.from(grapheme).some((char) => !isSupported(char.codePointAt(0)!))) found.add(grapheme);
    }
    return [...found];
}

export const isBlankText = (text: string) => text.trim().length === 0;
