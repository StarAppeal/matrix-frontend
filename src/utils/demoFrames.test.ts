import { decodeDemoFrames, DEMO_FRAME_BYTES } from '@/src/utils/demoFrames';

// Same layout as scripts/record-demo-frames.mjs writes, before gzip
function encode(frames: Uint8Array[], fps = 10, magic = 'LMXF', version = 1) {
    const data = new Uint8Array(6 + frames.length * DEMO_FRAME_BYTES);
    data.set([...magic].map((c) => c.charCodeAt(0)), 0);
    data[4] = version;
    data[5] = fps;
    frames.forEach((frame, index) => {
        const previous = frames[index - 1];
        for (let i = 0; i < DEMO_FRAME_BYTES; i++) {
            data[6 + index * DEMO_FRAME_BYTES + i] = previous ? frame[i] ^ previous[i] : frame[i];
        }
    });
    return data;
}

const frame = (fill: number) => new Uint8Array(DEMO_FRAME_BYTES).fill(fill);

describe('decodeDemoFrames', () => {
    it('restores frames that were stored as differences to the previous one', () => {
        const frames = [frame(0), frame(200), frame(200), frame(7)];
        frames[2][5] = 99;

        const decoded = decodeDemoFrames(encode(frames, 12));

        expect(decoded.fps).toBe(12);
        expect(decoded.frames).toEqual(frames);
    });

    it('rejects an unknown format or version', () => {
        expect(() => decodeDemoFrames(encode([frame(1)], 10, 'NOPE'))).toThrow('Unknown demo frame format');
        expect(() => decodeDemoFrames(encode([frame(1)], 10, 'LMXF', 2))).toThrow('Unknown demo frame format');
    });

    it('rejects a truncated file', () => {
        const data = encode([frame(1), frame(2)]);
        expect(() => decodeDemoFrames(data.subarray(0, data.length - 1))).toThrow('Corrupt demo frames');
        expect(() => decodeDemoFrames(data.subarray(0, 6))).toThrow('Corrupt demo frames');
    });
});
