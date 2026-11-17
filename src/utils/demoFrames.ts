// Written by scripts/record-demo-frames.mjs, served from public/
export const DEMO_FRAMES_URL = "/demo/frames.bin.gz";
export const DEMO_FRAME_BYTES = 64 * 64 * 3;

const MAGIC = "LMXF";
const VERSION = 1;
const HEADER_BYTES = 6;

export type DemoFrames = { fps: number; frames: Uint8Array[] };

/** Each stored frame is XORed with the one before it. */
export function decodeDemoFrames(data: Uint8Array): DemoFrames {
    const magic = String.fromCharCode(...data.subarray(0, MAGIC.length));
    if (magic !== MAGIC || data[4] !== VERSION) {
        throw new Error("Unknown demo frame format");
    }

    const fps = data[5];
    const body = data.subarray(HEADER_BYTES);
    if (fps === 0 || body.length === 0 || body.length % DEMO_FRAME_BYTES !== 0) {
        throw new Error("Corrupt demo frames");
    }

    const frames: Uint8Array[] = [];
    let previous: Uint8Array | null = null;
    for (let offset = 0; offset < body.length; offset += DEMO_FRAME_BYTES) {
        const frame = body.slice(offset, offset + DEMO_FRAME_BYTES);
        if (previous) {
            for (let i = 0; i < DEMO_FRAME_BYTES; i++) frame[i] ^= previous[i];
        }
        frames.push(frame);
        previous = frame;
    }
    return { fps, frames };
}

const isGzip = (data: Uint8Array) => data[0] === 0x1f && data[1] === 0x8b;

export async function loadDemoFrames(url = DEMO_FRAMES_URL): Promise<DemoFrames> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Demo frames: HTTP ${res.status}`);

    let data = new Uint8Array(await res.arrayBuffer());
    // A server that adds Content-Encoding: gzip makes fetch unpack the file already
    if (isGzip(data)) {
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
        data = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return decodeDemoFrames(data);
}
