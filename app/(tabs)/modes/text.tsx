import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import ColorSelector from "@/src/components/themed/ColorSelector";
import {View, Text} from "react-native";
import {MatrixState} from '@/src/model/User';
import {useMatrixStore} from "@/src/stores";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import {useTranslation} from "react-i18next";

type TextProps = MatrixState['text'];

export default function TextScreen() {
    const {t} = useTranslation();
    const textConfig = useMatrixStore((s) => s.matrixState.text);
    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);

    const updateTextProp = (prop: Partial<TextProps>) => {
        updateModeConfig('text', prop);
    };

    return (
        <ModeScreenLayout
            mode="text"
            title={t('modes.textScreen.title')}
            subtitle={t('modes.textScreen.subtitle')}
            icon="type"
            settingsTitle={t('modes.textScreen.settingsTitle')}
            settingsDescription={t('modes.textScreen.settingsDescription')}
        >
            <ThemedTextInput
                label={t('modes.textScreen.yourText')}
                value={textConfig.text}
                onChangeText={(text) => updateTextProp({text})}
                className="my-0"
            />

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.textScreen.fontSize')}
                </Text>
                <ThemedSegmentedButtons
                    value={textConfig.size.toString()}
                    onValueChange={(val) => updateTextProp({size: parseInt(val, 10)})}
                    options={{
                        '1': t('modes.textScreen.small'),
                        '2': t('modes.textScreen.medium'),
                        '3': t('modes.textScreen.large'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.textScreen.speed')}
                </Text>
                <ThemedSegmentedButtons
                    value={textConfig.speed.toString()}
                    onValueChange={(val) => updateTextProp({speed: parseInt(val, 10)})}
                    options={{
                        '3': t('modes.textScreen.slow'),
                        '5': t('modes.textScreen.normal'),
                        '10': t('modes.textScreen.fast'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.textScreen.alignment')}
                </Text>
                <ThemedSegmentedButtons
                    value={textConfig.align}
                    onValueChange={(align) => updateTextProp({align: align as 'left' | 'center' | 'right'})}
                    options={{
                        left: t('modes.textScreen.left'),
                        center: t('modes.textScreen.center'),
                        right: t('modes.textScreen.right'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                    {t('modes.textScreen.textColor')}
                </Text>
                <ColorSelector
                    onSelect={(color) => updateTextProp({color})}
                    defaultColor={textConfig.color}
                />
            </View>
        </ModeScreenLayout>
    );
}