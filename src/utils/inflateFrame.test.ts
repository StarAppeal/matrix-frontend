import { deflateRawSync } from 'zlib';
import { canInflateRaw, inflateRaw } from '@/src/utils/inflateFrame';

describe('inflateRaw', () => {
    it('restores a frame the sidecar deflated', async () => {
        const frame = new Uint8Array(64 * 64 * 3);
        frame.fill(245, 300, 360);
        const compressed = deflateRawSync(frame);

        expect(canInflateRaw()).toBe(true);
        expect(await inflateRaw(compressed.buffer.slice(compressed.byteOffset, compressed.byteOffset + compressed.length))).toEqual(frame);
    });
});
