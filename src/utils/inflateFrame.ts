// Browsers before 2023 know DecompressionStream, but only for gzip and deflate
export function canInflateRaw(): boolean {
    try {
        new DecompressionStream("deflate-raw");
        return true;
    } catch {
        return false;
    }
}

/** Unpacks a frame the sidecar sent raw-deflated (`format: "deflate"`). */
export async function inflateRaw(data: ArrayBuffer): Promise<Uint8Array> {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}
