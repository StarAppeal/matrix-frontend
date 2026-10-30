import React, {useMemo, useState, useEffect} from "react";
import {useMatrixStore} from "@/src/stores";
import {useAuth} from "@/src/stores/authStore";
import {restService} from "@/src/services/RestService";
import ThemedCheckbox from "@/src/components/themed/ThemedCheckbox";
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
            "artist": "Rick Astley",
            "imageUrl": "https://lastfm.freetls.fastly.net/i/u/300x300/7eedf5854f216eba1908447afdb746d6.jpg"
        }
    }], []);

    const [binaryBuffer, setBinaryBuffer] = useState<ArrayBuffer | null>(null);

    useEffect(() => {
        const url = mockMusicData[0].payload.imageUrl;
        if (url) {
            restService.getBinaryFrameFromUrl("music", url).then(buffer => {
                setBinaryBuffer(buffer);
            });
        }
    }, [mockMusicData]);

    return (
        <ModeScreenLayout
            mode="music"
            title={t('modes.musicScreen.title')}
            subtitle={t('modes.musicScreen.subtitle')}
            icon="music"
            additionalPayload={mockMusicData}
            additionalBinaryPayload={binaryBuffer}
            disableSave={!hasLastFm}
            warningText={!hasLastFm ? t('modes.musicScreen.warningText') : undefined}
            settingsTitle={t('modes.musicScreen.settingsTitle')}
            settingsDescription={t('modes.musicScreen.settingsDescription')}
        >
            <ThemedCheckbox
                label={t('modes.musicScreen.fullscreen')}
                description={t('modes.musicScreen.fullscreenDescription')}
                value={musicConfig.fullscreen}
                onValueChange={(fullscreen) => updateModeConfig('music', {fullscreen})}
            />
        </ModeScreenLayout>
    );
}