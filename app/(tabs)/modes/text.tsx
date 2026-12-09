import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import ColorSelector from "@/src/components/themed/ColorSelector";
import {View} from "react-native";
import {MatrixState} from '@/src/model/User';
import {useMatrixStore} from "@/src/stores";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import FieldLabel from "@/src/components/FieldLabel";
import {useTranslation} from "react-i18next";
import {isBlankText, MAX_TEXT_LENGTH, unsupportedCharacters} from "@/src/utils/matrixText";

type TextProps = MatrixState['text'];

export default function TextScreen() {
    const {t} = useTranslation();
    const textConfig = useMatrixStore((s) => s.matrixState.text);
    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);

    const updateTextProp = (prop: Partial<TextProps>) => {
        updateModeConfig('text', prop);
    };

    const isBlank = isBlankText(textConfig.text);
    const unsupported = unsupportedCharacters(textConfig.text);
    const hint = isBlank
        ? t('modes.textScreen.emptyHint')
        : unsupported.length > 0
            ? t('modes.textScreen.unsupportedHint', {chars: unsupported.join(' ')})
            : undefined;

    return (
        <ModeScreenLayout
            mode="text"
            title={t('modes.textScreen.title')}
            subtitle={t('modes.textScreen.subtitle')}
            disableSave={isBlank}
        >
            <ThemedTextInput
                label={t('modes.textScreen.yourText')}
                value={textConfig.text}
                onChangeText={(text) => updateTextProp({text})}
                maxLength={MAX_TEXT_LENGTH}
                showCounter
                description={hint}
                className="my-0"
            />

            <View>
                <FieldLabel>{t('modes.textScreen.fontSize')}</FieldLabel>
                <ThemedSegmentedButtons
                    value={textConfig.size.toString()}
                    onValueChange={(val) => updateTextProp({size: parseInt(val, 10)})}
                    // One option per font the controller ships (fonts/tamzen/1-5.bdf)
                    options={{
                        '1': t('modes.textScreen.sizeXs'),
                        '2': t('modes.textScreen.sizeS'),
                        '3': t('modes.textScreen.sizeM'),
                        '4': t('modes.textScreen.sizeL'),
                        '5': t('modes.textScreen.sizeXl'),
                    }}
                    className="my-0"
                />
            </View>

            <View>
                <FieldLabel>{t('modes.textScreen.speed')}</FieldLabel>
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
                <FieldLabel>{t('modes.textScreen.alignment')}</FieldLabel>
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
                <FieldLabel>{t('modes.textScreen.textColor')}</FieldLabel>
                <ColorSelector
                    onSelect={(color) => updateTextProp({color})}
                    defaultColor={textConfig.color}
                />
            </View>
        </ModeScreenLayout>
    );
}