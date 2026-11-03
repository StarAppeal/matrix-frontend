import {
    blankFrame,
    decodeFrame,
    drawLine,
    encodeFrame,
    floodFill,
    FRAME_BYTES,
    framesEqual,
    getPixel,
    MATRIX_SIZE,
    Rgb,
    setPixel,
} from './pixelArt';

const RED: Rgb = [255, 0, 0];
const BLUE: Rgb = [0, 0, 255];
const BLACK: Rgb = [0, 0, 0];

const lit = (frame: Uint8Array) => {
    const points: string[] = [];
    for (let y = 0; y < MATRIX_SIZE; y++) {
        for (let x = 0; x < MATRIX_SIZE; x++) {
            if (getPixel(frame, x, y).some((c) => c !== 0)) points.push(`${x},${y}`);
        }
    }
    return points;
};

describe('setPixel', () => {
    it('writes the color at the given position', () => {
        const frame = blankFrame();
        setPixel(frame, 3, 2, RED);
        expect(getPixel(frame, 3, 2)).toEqual(RED);
        expect(lit(frame)).toEqual(['3,2']);
    });

    it.each([
        [-1, 0],
        [0, -1],
        [MATRIX_SIZE, 0],
        [0, MATRIX_SIZE],
    ])('ignores out-of-bounds position (%i, %i)', (x, y) => {
        const frame = blankFrame();
        setPixel(frame, x, y, RED);
        expect(framesEqual(frame, blankFrame())).toBe(true);
    });
});

describe('drawLine', () => {
    it('draws a horizontal line including both endpoints', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 1, y: 5 }, { x: 4, y: 5 }, RED);
        expect(lit(frame)).toEqual(['1,5', '2,5', '3,5', '4,5']);
    });

    it('draws a vertical line', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 2, y: 1 }, { x: 2, y: 3 }, RED);
        expect(lit(frame)).toEqual(['2,1', '2,2', '2,3']);
    });

    it('draws a diagonal line', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 0, y: 0 }, { x: 3, y: 3 }, RED);
        expect(lit(frame)).toEqual(['0,0', '1,1', '2,2', '3,3']);
    });

    it('draws the same pixels in both directions', () => {
        const a = blankFrame();
        const b = blankFrame();
        drawLine(a, { x: 2, y: 3 }, { x: 40, y: 17 }, RED);
        drawLine(b, { x: 40, y: 17 }, { x: 2, y: 3 }, RED);
        expect(framesEqual(a, b)).toBe(true);
    });

    it('leaves no gaps on a steep line', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 10, y: 0 }, { x: 13, y: 30 }, RED);
        for (let y = 0; y <= 30; y++) {
            const row = lit(frame).filter((p) => p.endsWith(`,${y}`));
            expect(row.length).toBeGreaterThan(0);
        }
    });

    it('sets a single pixel when start equals end', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 7, y: 7 }, { x: 7, y: 7 }, RED);
        expect(lit(frame)).toEqual(['7,7']);
    });
});

describe('floodFill', () => {
    it('fills the whole blank frame', () => {
        const frame = blankFrame();
        floodFill(frame, { x: 0, y: 0 }, RED);
        expect(lit(frame)).toHaveLength(MATRIX_SIZE * MATRIX_SIZE);
    });

    it('stays inside a closed area', () => {
        const frame = blankFrame();
        // Box with walls from (2,2) to (6,6)
        drawLine(frame, { x: 2, y: 2 }, { x: 6, y: 2 }, BLUE);
        drawLine(frame, { x: 6, y: 2 }, { x: 6, y: 6 }, BLUE);
        drawLine(frame, { x: 6, y: 6 }, { x: 2, y: 6 }, BLUE);
        drawLine(frame, { x: 2, y: 6 }, { x: 2, y: 2 }, BLUE);

        floodFill(frame, { x: 4, y: 4 }, RED);

        expect(getPixel(frame, 3, 3)).toEqual(RED);
        expect(getPixel(frame, 5, 5)).toEqual(RED);
        expect(getPixel(frame, 2, 2)).toEqual(BLUE);
        expect(getPixel(frame, 0, 0)).toEqual(BLACK);
    });

    it('does not leak through a diagonal gap (4-connected)', () => {
        const frame = blankFrame();
        setPixel(frame, 1, 0, BLUE);
        setPixel(frame, 0, 1, BLUE);
        // (0,0) only touches the wall pixels, diagonal (1,1) is out of reach
        floodFill(frame, { x: 0, y: 0 }, RED);
        expect(getPixel(frame, 0, 0)).toEqual(RED);
        expect(getPixel(frame, 1, 1)).toEqual(BLACK);
    });

    it('does nothing when the color is already the target color', () => {
        const frame = blankFrame();
        setPixel(frame, 5, 5, RED);
        const before = frame.slice();
        floodFill(frame, { x: 5, y: 5 }, RED);
        expect(framesEqual(frame, before)).toBe(true);
    });

    it('ignores a start point outside the matrix', () => {
        const frame = blankFrame();
        floodFill(frame, { x: -1, y: 0 }, RED);
        floodFill(frame, { x: 0, y: MATRIX_SIZE }, RED);
        expect(framesEqual(frame, blankFrame())).toBe(true);
    });
});

describe('encodeFrame / decodeFrame', () => {
    it('round-trips a frame', () => {
        const frame = blankFrame();
        drawLine(frame, { x: 0, y: 0 }, { x: 63, y: 63 }, RED);
        setPixel(frame, 10, 20, [1, 2, 3]);

        const decoded = decodeFrame(encodeFrame(frame));

        expect(decoded).not.toBeNull();
        expect(framesEqual(decoded!, frame)).toBe(true);
    });

    it('returns null for a payload with the wrong length', () => {
        expect(decodeFrame(btoa('too short'))).toBeNull();
        expect(decodeFrame(btoa('x'.repeat(FRAME_BYTES + 1)))).toBeNull();
    });

    it('returns null for invalid base64', () => {
        expect(decodeFrame('%%% not base64 %%%')).toBeNull();
    });
});

describe('framesEqual', () => {
    it('compares content, not identity', () => {
        expect(framesEqual(blankFrame(), blankFrame())).toBe(true);
    });

    it('detects a single differing byte', () => {
        const other = blankFrame();
        other[FRAME_BYTES - 1] = 1;
        expect(framesEqual(blankFrame(), other)).toBe(false);
    });

    it('detects different lengths', () => {
        expect(framesEqual(new Uint8Array(3), new Uint8Array(6))).toBe(false);
    });
});
