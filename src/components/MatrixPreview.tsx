import React, {useEffect, useRef, useState, useCallback} from 'react';
import {Text, View, Modal, TouchableOpacity} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {useMatrixStore} from '@/src/stores';
import {useIsFocused} from 'expo-router';
import {useTranslation} from 'react-i18next';
import {MatrixState} from '@/src/model/User';
import {useSidecarFrames} from '@/src/hooks/useSidecarFrames';
import MatrixFrame from '@/src/components/MatrixFrame';
import LedMatrixCanvas from '@/src/components/LedMatrixCanvas';

export interface AdditionalInitialPayload {
    type: string;
    payload: any;
}

interface MatrixPreviewProps {
    mode: MatrixState['global']['mode'];
    additionalPayload?: AdditionalInitialPayload[];
    additionalBinaryPayload?: ArrayBuffer | null;
}

export default function MatrixPreview({
    mode,
    additionalPayload,
    additionalBinaryPayload
}: MatrixPreviewProps) {
    const {t} = useTranslation();
    const isFocused = useIsFocused();
    const {status, isConnected, hasFrame, source, send, clearFrame} = useSidecarFrames({enabled: isFocused});
    const [isFullScreen, setIsFullScreen] = useState(false);
    const brightness = useMatrixStore(s => s.matrixState.global.brightness);

    const sendStateUpdate = useCallback(() => {
        const fullState = useMatrixStore.getState().matrixState;
        send(JSON.stringify({
            type: "STATE",
            payload: {
                global: {...fullState.global, mode: mode},
                [mode]: fullState[mode as keyof typeof fullState]
            }
        }));
    }, [mode, send]);

    // Hide the old mode's frame at once, so no ghost image stays until the new one arrives
    useEffect(() => {
        clearFrame();
    }, [mode, clearFrame]);

    useEffect(() => {
        if (isConnected) sendStateUpdate();
    }, [isConnected, sendStateUpdate]);

    useEffect(() => {
        if (isConnected && additionalPayload?.length) {
            additionalPayload.forEach(payload => send(JSON.stringify(payload)));
        }
    }, [isConnected, additionalPayload, send]);

    useEffect(() => {
        if (isConnected && additionalBinaryPayload) {
            send(additionalBinaryPayload);
        }
    }, [isConnected, additionalBinaryPayload, send]);

    // Follow edits in the form (colors, sliders, ...)
    const currentModeConfig = useMatrixStore((s) => s.matrixState[mode as keyof typeof s.matrixState]);
    const previousConfigRef = useRef(currentModeConfig);

    useEffect(() => {
        if (isConnected && previousConfigRef.current !== currentModeConfig) {
            sendStateUpdate();
            previousConfigRef.current = currentModeConfig;
        }
    }, [currentModeConfig, isConnected, sendStateUpdate]);

    return (
        <View className="items-center justify-center my-4 w-full">
            <MatrixFrame
                source={source}
                status={status}
                hasFrame={hasFrame}
                onPress={() => setIsFullScreen(true)}
                accessibilityLabel={t('preview.openFullscreen')}
                brightness={brightness}
                badge={
                    <View className="bg-black/40 p-2 rounded-full border border-white/5 opacity-50">
                        <Feather name="maximize-2" size={18} color="rgba(255,255,255,0.6)"/>
                    </View>
                }
            />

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

                    <View className="w-full max-w-[80vw] max-h-[80vh] aspect-square bg-black border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                        <LedMatrixCanvas source={source} brightness={brightness}/>
                    </View>

                    <Text className="text-white/50 mt-8 text-sm font-mono">
                        {t('preview.fullscreen')}
                    </Text>
                </View>
            </Modal>
        </View>
    );
}
