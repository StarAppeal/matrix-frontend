import React from "react";
import {View, Text} from "react-native";
import {useMatrixStore} from "@/src/stores";
import ColorSelector from "@/src/components/themed/ColorSelector";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import {useTranslation} from "react-i18next";

export default function GameOfLifeScreen() {
    const {t} = useTranslation();
    const golConfig = useMatrixStore((s) => s.matrixState.game_of_life);
    const updateGolConfig = useMatrixStore((s) => s.updateGameOfLifeConfig);

    return (
        <ModeScreenLayout
            mode="game_of_life"
            title={t('modes.golScreen.title')}
            subtitle={t('modes.golScreen.subtitle')}
            icon="cpu"
            settingsTitle={t('modes.golScreen.settingsTitle')}
            settingsDescription={t('modes.golScreen.settingsDescription')}
        >
            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.golScreen.cellSize')}
                </Text>
                <ThemedSegmentedButtons
                    value={golConfig.cell_size.toString()}
                    onValueChange={(val) => updateGolConfig({cell_size: parseInt(val, 10)})}
                    options={{
                        '1': t('modes.golScreen.1px'),
                        '2': t('modes.golScreen.2px'),
                        '4': t('modes.golScreen.4px'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.golScreen.speed')}
                </Text>
                <ThemedSegmentedButtons
                    value={golConfig.speed.toString()}
                    onValueChange={(val) => updateGolConfig({speed: parseInt(val, 10)})}
                    options={{
                        '2': t('modes.golScreen.slow'),
                        '10': t('modes.golScreen.normal'),
                        '30': t('modes.golScreen.fast'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.golScreen.cellColor')}
                </Text>
                <ColorSelector
                    onSelect={(color) => updateGolConfig({color})}
                    defaultColor={golConfig.color}
                />
            </View>
        </ModeScreenLayout>
    );
}