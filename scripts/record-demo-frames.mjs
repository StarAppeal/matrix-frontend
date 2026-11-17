#!/usr/bin/env node
// Records the landing page's demo loop from a guest's virtual matrix in the local dev stack.
// Needs GUEST_ACCESS_ENABLED=true in the backend. Usage: node scripts/record-demo-frames.mjs
import { gzipSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BASE_URL = process.env.LMX_BASE_URL ?? "http://localhost:8080";
const SIDECAR_URL = process.env.LMX_SIDECAR_URL ?? "ws://127.0.0.1:8765";
const OUT_FILE = path.join(import.meta.dirname, "../public/demo/frames.bin.gz");

// Keep in sync with src/utils/demoFrames.ts
const MAGIC = "LMXF";
const VERSION = 1;
const FPS = 10;
const FRAME_BYTES = 64 * 64 * 3;

const SCENE_START_TIMEOUT_MS = 15_000;
const SCENE_SETTLE_MS = 1500;

const SCENES = [
    { name: "clock", seconds: 4, show: (session) => setMode(session, "clock") },
    {
        name: "text",
        seconds: 7,
        show: (session) =>
            devApi(session, "/display/text", { text: "Hello from curl", color: "#f5a524", size: 2, speed: 5 }),
    },
    { name: "music", seconds: 5, show: (session) => setMode(session, "music") },
    { name: "pet", seconds: 5, show: (session) => setMode(session, "tamagotchi") },
    { name: "game of life", seconds: 6, show: (session) => setMode(session, "game_of_life") },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, { token, body, method = body ? "POST" : "GET" } = {}) {
    const res = await fetch(url, {
        method,
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(json)}`);
    return json.data;
}

async function setMode(session, mode) {
    const user = await request(`${BASE_URL}/api/user/me`, { token: session.token });
    const lastState = { ...user.lastState, global: { ...user.lastState.global, mode, brightness: 100 } };
    await request(`${BASE_URL}/api/user/me/state`, { token: session.token, method: "PUT", body: { lastState } });
}

function devApi(session, route, body) {
    return request(`${BASE_URL}/api/v1${route}`, { token: session.apiKey, body });
}

function connectSidecar(token, device) {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(SIDECAR_URL);
        ws.binaryType = "arraybuffer";
        const feed = { latest: null, ws };

        ws.onopen = () => ws.send(JSON.stringify({ type: "AUTH", token, device, format: "raw" }));
        ws.onerror = () => reject(new Error(`Cannot reach the sidecar at ${SIDECAR_URL}`));
        ws.onmessage = (event) => {
            if (event.data instanceof ArrayBuffer) {
                if (event.data.byteLength === FRAME_BYTES) feed.latest = new Uint8Array(event.data);
                return;
            }
            const message = JSON.parse(event.data);
            if (message.type === "AUTH_SUCCESS") resolve(feed);
            else if (["ERROR", "START_FAILED", "BUSY", "RATE_LIMITED"].includes(message.type)) {
                reject(new Error(`Sidecar answered ${message.type}`));
            }
        };
    });
}

async function waitForChange(feed, before) {
    const deadline = Date.now() + SCENE_START_TIMEOUT_MS;
    while (Date.now() < deadline) {
        if (feed.latest && (!before || !Buffer.from(feed.latest).equals(Buffer.from(before)))) break;
        await sleep(100);
    }
    await sleep(SCENE_SETTLE_MS);
}

async function record(feed, seconds) {
    const frames = [];
    for (let i = 0; i < seconds * FPS; i++) {
        frames.push(Uint8Array.from(feed.latest));
        await sleep(1000 / FPS);
    }
    return frames;
}

function encode(frames) {
    const header = Buffer.alloc(6);
    header.write(MAGIC, 0, "ascii");
    header[4] = VERSION;
    header[5] = FPS;
    // Each frame is XORed with the previous one, so unchanged pixels become zeros and compress well
    const body = Buffer.alloc(frames.length * FRAME_BYTES);
    frames.forEach((frame, index) => {
        const previous = frames[index - 1];
        for (let i = 0; i < FRAME_BYTES; i++) {
            body[index * FRAME_BYTES + i] = previous ? frame[i] ^ previous[i] : frame[i];
        }
    });
    return gzipSync(Buffer.concat([header, body]), { level: 9 });
}

async function main() {
    const guest = await request(`${BASE_URL}/api/auth/guest`, { body: { timezone: "Europe/Berlin" } });
    const session = { token: guest.token, apiKey: guest.apiKey };
    let feed;
    try {
        const devices = await request(`${BASE_URL}/api/devices`, { token: session.token });
        const device = devices.find((d) => d.kind === "virtual");
        if (!device) throw new Error("The guest has no virtual matrix");

        feed = await connectSidecar(session.token, device.id);
        const frames = [];
        for (const scene of SCENES) {
            const before = feed.latest;
            await scene.show(session);
            await waitForChange(feed, before);
            frames.push(...(await record(feed, scene.seconds)));
            console.log(`Recorded ${scene.name}: ${scene.seconds} s`);
        }

        const data = encode(frames);
        mkdirSync(path.dirname(OUT_FILE), { recursive: true });
        writeFileSync(OUT_FILE, data);
        console.log(`Wrote ${frames.length} frames, ${(data.length / 1024).toFixed(0)} KiB to ${OUT_FILE}`);
    } finally {
        feed?.ws.close();
        await request(`${BASE_URL}/api/auth/logout`, { token: session.token, body: {} }).catch(() => {});
    }
}

main().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
