import React, {useMemo} from "react";
import {View, Text} from "react-native";
import ColorSelector from "@/src/components/themed/ColorSelector";
import  {AdditionalInitialPayload} from "@/src/components/MatrixPreview";
import {useMatrixStore} from "@/src/stores";
import {useAuth} from "@/src/stores/authStore";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import {useTranslation} from "react-i18next";

const mockClockData: AdditionalInitialPayload =
    {
        "type": "WEATHER_UPDATE",
        "payload": {
            "weather": {
                "temp": {"cur": 13.64, "min": 12.32, "max": 14.05},
                "feelsLike": {"cur": 13.02},
                "pressure": 1013,
                "humidity": 75,
                "clouds": 0,
                "visibility": 10000,
                "wind": {"deg": 200, "speed": 2.57},
                "rain": 0,
                "snow": 0,
                "conditionId": 800,
                "main": "Clear",
                "description": "clear sky",
                "icon": {"url": "http://openweathermap.org/img/wn/01n@2x.png", "raw": "01n"}
            }
        }
    }


export default function ClockScreen() {
    const {t} = useTranslation();
    const authenticatedUser = useAuth((s) => s.authenticatedUser);
    const clockConfig = useMatrixStore((s) => s.matrixState.clock);
    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);

    const combinedMemoPayload: AdditionalInitialPayload[] = useMemo(() => [
        {
            "type": "SETTINGS",
            "payload": {"timezone": authenticatedUser?.timezone || "Etc/UTC"}
        },
        mockClockData
    ], [authenticatedUser?.timezone]);

    return (
        <ModeScreenLayout
            mode="clock"
            title={t('modes.clockScreen.title')}
            subtitle={t('modes.clockScreen.subtitle')}
            icon="clock"
            additionalPayload={combinedMemoPayload}
            settingsTitle={t('modes.clockScreen.settingsTitle')}
            settingsDescription={t('modes.clockScreen.settingsDescription')}
        >
            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.clockScreen.clockColor')}
                </Text>
                <ColorSelector
                    onSelect={(color) => updateModeConfig('clock', {color})}
                    defaultColor={clockConfig.color}
                />
            </View>
        </ModeScreenLayout>
    );
}