import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { restService } from "@/src/services/RestService";
import { canInflateRaw, inflateRaw } from "@/src/utils/inflateFrame";

const PREVIEW_WS_URL = process.env.EXPO_PUBLIC_PREVIEW_WS_URL!;
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;
// ERROR can still be a hiccup (a token that expired mid-reconnect), so retry a few times before giving up
const MAX_AUTH_REJECTIONS = 3;

/** Raw 64x64 RGB on web, a PNG data URL on native (no canvas there yet). */
export type MatrixFrame = Uint8Array | string;

export type SidecarStatus = "connecting" | "live" | "busy" | "unavailable";

/** Holds the newest frame outside React state, so 30 fps don't re-render the tree. */
export class FrameSource {
    private frame: MatrixFrame | null = null;
    private listeners = new Set<(frame: MatrixFrame | null) => void>();

    get latest() {
        return this.frame;
    }

    push(frame: MatrixFrame | null) {
        this.frame = frame;
        this.listeners.forEach((listener) => listener(frame));
    }

    subscribe(listener: (frame: MatrixFrame | null) => void) {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }
}

export function usePageVisible() {
    const [visible, setVisible] = useState(
        Platform.OS !== "web" || typeof document === "undefined" || document.visibilityState === "visible"
    );
    useEffect(() => {
        if (Platform.OS !== "web" || typeof document === "undefined") return;
        const update = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", update);
        return () => document.removeEventListener("visibilitychange", update);
    }, []);
    return visible;
}

interface Options {
    /** Watch this virtual device; without it the socket is the user's editor preview. */
    device?: string;
    enabled: boolean;
}

export function useSidecarFrames({ device, enabled }: Options) {
    const visible = usePageVisible();
    const active = enabled && visible;

    const wsRef = useRef<WebSocket | null>(null);
    const [source] = useState(() => new FrameSource());
    const hasFrameRef = useRef(false);
    const [hasFrame, setHasFrame] = useState(false);
    const [status, setStatus] = useState<SidecarStatus>("connecting");

    const clearFrame = useCallback(() => {
        hasFrameRef.current = false;
        setHasFrame(false);
        source.push(null);
    }, [source]);

    const send = useCallback((data: string | ArrayBuffer) => {
        const ws = wsRef.current;
        if (ws?.readyState !== WebSocket.OPEN) return false;
        ws.send(data);
        return true;
    }, []);

    useEffect(() => {
        if (!active) return;

        let ws: WebSocket | null = null;
        let isMounted = true;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let reconnectAttempt = 0;
        let rejected = false;
        let authRejections = 0;
        const raw = Platform.OS === "web";
        // About 30x less data per frame, which is what limits how many viewers the server can feed
        const deflate = raw && canInflateRaw();

        const onFrame = (frame: MatrixFrame) => {
            source.push(frame);
            if (!hasFrameRef.current) {
                hasFrameRef.current = true;
                setHasFrame(true);
            }
        };

        // The sidecar closes all sockets when the preview service restarts, so
        // reconnecting is what brings the frames back after a deploy.
        const scheduleReconnect = (delayOverride?: number) => {
            if (!isMounted || rejected || reconnectTimer) return;
            const delay = delayOverride
                ?? Math.min(RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempt, RECONNECT_MAX_DELAY_MS);
            reconnectAttempt += 1;
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, delay);
        };

        const connect = async () => {
            try {
                const res = await restService.getSelfToken();
                if (!isMounted) return;

                const token = res.ok ? res.data.token : null;
                if (!token) {
                    scheduleReconnect();
                    return;
                }

                ws = new WebSocket(PREVIEW_WS_URL);
                ws.binaryType = "arraybuffer";
                wsRef.current = ws;

                ws.onopen = () => {
                    ws?.send(JSON.stringify({
                        type: "AUTH",
                        token,
                        ...(device ? { device } : {}),
                        ...(raw ? { format: deflate ? "deflate" : "raw" } : {}),
                    }));
                };

                // Inflating is async, chaining keeps the frames in order
                let decoding = Promise.resolve();
                ws.onmessage = (event) => {
                    if (event.data instanceof ArrayBuffer) {
                        if (!deflate) {
                            onFrame(new Uint8Array(event.data));
                            return;
                        }
                        const data = event.data;
                        decoding = decoding
                            .then(() => inflateRaw(data))
                            .then((frame) => {
                                if (isMounted) onFrame(frame);
                            })
                            .catch((e) => console.error("Sidecar frame inflate error:", e));
                        return;
                    }
                    try {
                        const data = JSON.parse(event.data);
                        if (data.type === "AUTH_SUCCESS") {
                            reconnectAttempt = 0;
                            authRejections = 0;
                            if (isMounted) setStatus("live");
                        } else if (data.type === "ERROR") {
                            // Each retry fetches a fresh token; repeated rejections are final
                            authRejections += 1;
                            if (authRejections >= MAX_AUTH_REJECTIONS) {
                                rejected = true;
                                if (isMounted) setStatus("unavailable");
                            } else {
                                if (isMounted) setStatus("connecting");
                                scheduleReconnect();
                            }
                        } else if (data.type === "START_FAILED") {
                            // The backend could not start the device session, which may be transient
                            if (isMounted) setStatus("connecting");
                            scheduleReconnect();
                        } else if (data.type === "BUSY") {
                            if (isMounted) setStatus("busy");
                            scheduleReconnect(RECONNECT_MAX_DELAY_MS);
                        } else if (data.type === "PREVIEW_FRAME" && data.payload) {
                            onFrame(data.payload);
                        }
                    } catch (e) {
                        console.error("Sidecar message parse error:", e);
                    }
                };

                ws.onclose = () => {
                    if (!isMounted) return;
                    setStatus((current) => (current === "live" ? "connecting" : current));
                    scheduleReconnect();
                };
            } catch (e) {
                console.error("Error connecting to the sidecar:", e);
                scheduleReconnect();
            }
        };

        connect();

        return () => {
            isMounted = false;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            wsRef.current = null;
            setStatus("connecting");
            // A frame from before a pause may be long outdated
            clearFrame();
            if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
                ws.close();
            }
        };
    }, [active, device, source, clearFrame]);

    return { status, isConnected: status === "live", hasFrame, source, send, clearFrame };
}
