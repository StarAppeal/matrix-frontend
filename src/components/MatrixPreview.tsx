import React, {useEffect, useRef, useState, useCallback} from 'react';
import {ActivityIndicator, Image, Text, View, Pressable, Modal, TouchableOpacity, Platform} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {useMatrixStore} from '@/src/stores';
import {restService} from '@/src/services/RestService';
import {useIsFocused} from 'expo-router';
import {useTranslation} from 'react-i18next';
import {MatrixState} from '@/src/model/User';

const PREVIEW_WS_URL = process.env.EXPO_PUBLIC_PREVIEW_WS_URL!;
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;

export interface AdditionalInitialPayload {
    type: string;
    payload: any;
}

interface MatrixPreviewProps {
    mode: MatrixState['global']['mode'];
    additionalPayload?: AdditionalInitialPayload[];
    additionalBinaryPayload?: ArrayBuffer | null;
}

function MatrixImage({imgRef, hasFirstFrame, previewBase64}: {
    imgRef: React.RefObject<HTMLImageElement | null>;
    hasFirstFrame: boolean;
    previewBase64: string | null;
}) {
    if (Platform.OS === 'web') {
        return (
            <img
                ref={imgRef}
                alt="Matrix Preview"
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    imageRendering: 'pixelated',
                    display: hasFirstFrame ? 'block' : 'none',
                }}
            />
        );
    }

    return previewBase64 ? (
        <Image
            source={{uri: previewBase64}}
            className="w-full h-full"
            resizeMode="contain"
            fadeDuration={0}
            accessibilityIgnoresInvertColors
        />
    ) : null;
}

export default function MatrixPreview({
    mode,
    additionalPayload,
    additionalBinaryPayload
}: MatrixPreviewProps) {
    const {t} = useTranslation();
    const wsRef = useRef<WebSocket | null>(null);
    const isFocused = useIsFocused();

    const webImgRef = useRef<HTMLImageElement | null>(null);
    const webModalImgRef = useRef<HTMLImageElement | null>(null);
    const latestFrameRef = useRef<string | null>(null);
    const renderScheduledRef = useRef(false);

    const [isConnected, setIsConnected] = useState(false);
    const [hasFirstFrame, setHasFirstFrame] = useState(false);
    const [previewBase64, setPreviewFrame] = useState<string | null>(null);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [isUnavailable, setIsUnavailable] = useState(false);

    const getFullState = () => useMatrixStore.getState().matrixState;

    const sendStateUpdate = useCallback((ws: WebSocket) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const fullState = getFullState();

        const statePayload = {
            type: "STATE",
            payload: {
                global: {...fullState.global, mode: mode},
                [mode]: fullState[mode as keyof typeof fullState]
            }
        };
        ws.send(JSON.stringify(statePayload));
    }, [mode]);

    // 1. Wenn Modus wechselt -> Sofort alten Frame ausblenden, damit kein Geisterbild bleibt
    const [prevMode, setPrevMode] = useState(mode);
    if (prevMode !== mode) {
        setPrevMode(mode);
        setHasFirstFrame(false);
    }

    useEffect(() => {
        latestFrameRef.current = null;
        if (webImgRef.current) webImgRef.current.src = '';
        if (webModalImgRef.current) webModalImgRef.current.src = '';
    }, [mode]);

    // 2. WebSocket Lifecycle
    useEffect(() => {
        if (!isFocused) return;

        let ws: WebSocket | null = null;
        let isMounted = true;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let reconnectAttempt = 0;
        let authRejected = false;

        // The sidecar closes all sockets when the preview service restarts, so
        // reconnecting is what brings the preview back after a deploy.
        const scheduleReconnect = () => {
            if (!isMounted || authRejected || reconnectTimer) return;
            const delay = Math.min(RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempt, RECONNECT_MAX_DELAY_MS);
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

                const wsToken = res.ok ? res.data.token : null;
                if (!wsToken) {
                    scheduleReconnect();
                    return;
                }

                ws = new WebSocket(PREVIEW_WS_URL);
                wsRef.current = ws;

                ws.onopen = () => {
                    ws?.send(JSON.stringify({ type: "AUTH", token: wsToken }));
                };

                ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (data.type === "AUTH_SUCCESS") {
                            reconnectAttempt = 0;
                            if (isMounted) setIsConnected(true);
                        } else if (data.type === "ERROR") {
                            // Sidecar rejected the token; reconnecting would fail the same way
                            authRejected = true;
                            if (isMounted) setIsUnavailable(true);
                        } else if (data.type === "PREVIEW_FRAME" && data.payload) {
                            latestFrameRef.current = data.payload;

                            if (!renderScheduledRef.current) {
                                renderScheduledRef.current = true;
                                requestAnimationFrame(() => {
                                    if (!isMounted) return;
                                    const frame = latestFrameRef.current;

                                    if (Platform.OS === 'web') {
                                        if (webImgRef.current && frame) {
                                            webImgRef.current.src = frame;
                                        }
                                        if (webModalImgRef.current && frame) {
                                            webModalImgRef.current.src = frame;
                                        }
                                        setHasFirstFrame(true);
                                    } else {
                                        setPreviewFrame(frame);
                                        setHasFirstFrame(true);
                                    }
                                    renderScheduledRef.current = false;
                                });
                            }
                        }
                    } catch (e) {
                        console.error("WS Parse Error:", e);
                    }
                };

                ws.onclose = () => {
                    if (isMounted) {
                        setIsConnected(false);
                        scheduleReconnect();
                    }
                };
            } catch (e) {
                console.error("[Preview] Error connecting:", e);
                scheduleReconnect();
            }
        };

        connect();

        return () => {
            isMounted = false;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            renderScheduledRef.current = false;
            latestFrameRef.current = null;
            setIsConnected(false);
            setIsUnavailable(false);
            setHasFirstFrame(false);
            setPreviewFrame(null);
            if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
                ws.close();
            }
        };
    }, [isFocused]);

    // 3. Geordneter State-Sync nach Verbindung
    useEffect(() => {
        const ws = wsRef.current;
        if (isConnected && ws?.readyState === WebSocket.OPEN) {
            sendStateUpdate(ws);
        }
    }, [isConnected, sendStateUpdate]);

    useEffect(() => {
        const ws = wsRef.current;
        if (isConnected && ws?.readyState === WebSocket.OPEN && additionalPayload?.length) {
            additionalPayload.forEach(payload => ws.send(JSON.stringify(payload)));
        }
    }, [isConnected, additionalPayload]);

    useEffect(() => {
        const ws = wsRef.current;
        if (isConnected && ws?.readyState === WebSocket.OPEN && additionalBinaryPayload) {
            ws.send(additionalBinaryPayload);
        }
    }, [isConnected, additionalBinaryPayload]);

    // 4. Update bei Store-Änderung (Farben, Slider etc.)
    const currentModeConfig = useMatrixStore((s) => s.matrixState[mode as keyof typeof s.matrixState]);
    const previousConfigRef = useRef(currentModeConfig);

    useEffect(() => {
        if (isConnected && wsRef.current?.readyState === WebSocket.OPEN) {
            if (previousConfigRef.current !== currentModeConfig) {
                sendStateUpdate(wsRef.current);
                previousConfigRef.current = currentModeConfig;
            }
        }
    }, [currentModeConfig, isConnected, sendStateUpdate]);

    // 5. Fix für Modal im Web: Wenn Vollbild geöffnet wird, aktuellen Frame direkt reinkopieren!
    useEffect(() => {
        if (isFullScreen && Platform.OS === 'web' && webModalImgRef.current && latestFrameRef.current) {
            webModalImgRef.current.src = latestFrameRef.current;
        }
    }, [isFullScreen]);

    return (
        <View className="items-center justify-center my-4 w-full">
            <Pressable
                onPress={() => hasFirstFrame && setIsFullScreen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('preview.openFullscreen')}
                className="w-64 h-64 md:w-80 md:h-80 bg-black rounded-3xl border-[12px] border-[#2a2a2a] dark:border-[#1a1a1a] items-center justify-center overflow-hidden relative shadow-2xl"
                style={{ elevation: 15 }}
            >
                {!hasFirstFrame && isUnavailable && (
                    <View className="items-center px-4">
                        <Feather name="alert-triangle" size={32} color="#888"/>
                        <Text className="text-gray-500 mt-4 text-center text-xs font-medium uppercase tracking-widest">
                            {t('preview.unavailable')}
                        </Text>
                    </View>
                )}

                {!hasFirstFrame && !isUnavailable && (
                    <View className="items-center px-4">
                        <ActivityIndicator size="large" color="#888"/>
                        <Text className="text-gray-500 mt-4 text-center text-xs font-medium uppercase tracking-widest">
                            {t('preview.connecting')}
                        </Text>
                    </View>
                )}

                <MatrixImage imgRef={webImgRef} hasFirstFrame={hasFirstFrame} previewBase64={previewBase64}/>

                {hasFirstFrame && (
                    <View className="absolute top-3 right-3 bg-black/40 p-2 rounded-full border border-white/5 opacity-50">
                        <Feather name="maximize-2" size={18} color="rgba(255,255,255,0.6)"/>
                    </View>
                )}
            </Pressable>

            <Modal
                visible={isFullScreen}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsFullScreen(false)}
            >
                <View className="flex-1 bg-black/95 justify-center items-center">
                    <TouchableOpacity
                        onPress={() => setIsFullScreen(false)}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.close')}
                        className="absolute top-12 right-6 bg-white/10 p-3 rounded-full z-10"
                    >
                        <Feather name="x" size={28} color="white"/>
                    </TouchableOpacity>

                    <View className="w-full max-w-[80vw] max-h-[80vh] aspect-square bg-black border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                        <MatrixImage imgRef={webModalImgRef} hasFirstFrame={hasFirstFrame} previewBase64={previewBase64}/>
                    </View>

                    <Text className="text-white/50 mt-8 text-sm uppercase tracking-widest font-medium">
                        {t('preview.fullscreen')}
                    </Text>
                </View>
            </Modal>
        </View>
    );
}
