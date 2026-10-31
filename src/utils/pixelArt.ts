export const MATRIX_SIZE = 64;
export const FRAME_BYTES = MATRIX_SIZE * MATRIX_SIZE * 3;

export type Rgb = [number, number, number];
export type Point = { x: number; y: number };

// Frames are raw RGB, row by row: the format the backend stores and the controller draws 1:1
export const blankFrame = () => new Uint8Array(FRAME_BYTES);

const offsetOf = (x: number, y: number) => (y * MATRIX_SIZE + x) * 3;
const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < MATRIX_SIZE && y < MATRIX_SIZE;

export function getPixel(frame: Uint8Array, x: number, y: number): Rgb {
    const i = offsetOf(x, y);
    return [frame[i], frame[i + 1], frame[i + 2]];
}

export function setPixel(frame: Uint8Array, x: number, y: number, [r, g, b]: Rgb) {
    if (!inBounds(x, y)) return;
    const i = offsetOf(x, y);
    frame[i] = r;
    frame[i + 1] = g;
    frame[i + 2] = b;
}

// Pointer events arrive far apart on fast strokes; connect them so lines have no gaps
export function drawLine(frame: Uint8Array, from: Point, to: Point, color: Rgb) {
    let { x, y } = from;
    const dx = Math.abs(to.x - x);
    const dy = -Math.abs(to.y - y);
    const sx = x < to.x ? 1 : -1;
    const sy = y < to.y ? 1 : -1;
    let err = dx + dy;

    for (;;) {
        setPixel(frame, x, y, color);
        if (x === to.x && y === to.y) return;
        const e2 = 2 * err;
        if (e2 >= dy) {
            err += dy;
            x += sx;
        }
        if (e2 <= dx) {
            err += dx;
            y += sy;
        }
    }
}

export const sameColor = (a: Rgb, b: Rgb) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/** Fills the 4-connected area of the start pixel's color. */
export function floodFill(frame: Uint8Array, start: Point, color: Rgb) {
    if (!inBounds(start.x, start.y)) return;
    const target = getPixel(frame, start.x, start.y);
    if (sameColor(target, color)) return;

    const stack: Point[] = [start];
    while (stack.length > 0) {
        const { x, y } = stack.pop()!;
        if (!inBounds(x, y) || !sameColor(getPixel(frame, x, y), target)) continue;
        setPixel(frame, x, y, color);
        stack.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
    }
}

export const framesEqual = (a: Uint8Array, b: Uint8Array) =>
    a.length === b.length && a.every((byte, i) => byte === b[i]);

export function encodeFrame(frame: Uint8Array): string {
    let binary = '';
    for (const byte of frame) binary += String.fromCharCode(byte);
    return btoa(binary);
}

export function decodeFrame(encoded: string): Uint8Array | null {
    try {
        const binary = atob(encoded);
        if (binary.length !== FRAME_BYTES) return null;
        return Uint8Array.from(binary, (char) => char.charCodeAt(0));
    } catch {
        return null;
    }
}
