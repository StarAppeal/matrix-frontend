import React, {useMemo, useState, useEffect} from "react";
import {useMatrixStore} from "@/src/stores";
import {useAuth} from "@/src/stores/authStore";
import {restService} from "@/src/services/RestService";
import SwitchRow from "@/src/components/SwitchRow";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import {useTranslation} from "react-i18next";

export default function MusicScreen() {
    const {t} = useTranslation();
    const authenticatedUser = useAuth((s) => s.authenticatedUser);
    const musicConfig = useMatrixStore((s) => s.matrixState.music);
    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);
    const hasLastFm = !!authenticatedUser?.lastFmUsername;

    const mockMusicData = useMemo(() => [{
        "type": "MUSIC_UPDATE",
        "payload": {
            "isPlaying": true,
            "title": "Never Gonna Give You Up",
            "artist": "Rick Astley"
        }
    }], []);

    const [binaryBuffer, setBinaryBuffer] = useState<ArrayBuffer | null>(null);

    useEffect(() => {
        let cancelled = false;
        restService.getMusicDemoFrame().then(buffer => {
            if (!cancelled) {
                setBinaryBuffer(buffer);
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <ModeScreenLayout
            mode="music"
            title={t('modes.musicScreen.title')}
            subtitle={t('modes.musicScreen.subtitle')}
            additionalPayload={mockMusicData}
            additionalBinaryPayload={binaryBuffer}
            disableSave={!hasLastFm}
            warningText={!hasLastFm ? t('modes.musicScreen.warningText') : undefined}
        >
            <SwitchRow
                label={t('modes.musicScreen.fullscreen')}
                description={t('modes.musicScreen.fullscreenDescription')}
                value={musicConfig.fullscreen}
                onValueChange={(fullscreen) => updateModeConfig('music', {fullscreen})}
            />
        </ModeScreenLayout>
    );
}