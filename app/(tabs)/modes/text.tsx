import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import ColorSelector from "@/src/components/themed/ColorSelector";
import {View} from "react-native";
import {useCallback, useEffect, useRef, useState} from "react";
import {MatrixState} from '@/src/model/User';
import {useMatrixStore} from "@/src/stores";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import FieldLabel from "@/src/components/FieldLabel";
import {useTranslation} from "react-i18next";
import {isBlankText, MAX_TEXT_LENGTH, unsupportedCharacters} from "@/src/utils/matrixText";

type TextProps = MatrixState['text'];

// Typing stays local and reaches the store (and the preview) after a short pause. Writing every key
// to the store re-rendered the whole screen per key and hit React's update limit at machine speed.
const TEXT_SYNC_DELAY_MS = 150;

export default function TextScreen() {
    const {t} = useTranslation();
    const textConfig = useMatrixStore((s) => s.matrixState.text);
    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);

    const updateTextProp = (prop: Partial<TextProps>) => {
        updateModeConfig('text', prop);
    };

    const [draft, setDraft] = useState(textConfig.text);
    const [storeText, setStoreText] = useState(textConfig.text);
    // Changes from outside (server sync, reset) replace the local text
    if (textConfig.text !== storeText) {
        setStoreText(textConfig.text);
        setDraft(textConfig.text);
    }

    const pendingText = useRef<string | null>(null);
    const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const flushText = useCallback(() => {
        if (syncTimer.current) clearTimeout(syncTimer.current);
        syncTimer.current = null;
        if (pendingText.current === null) return;
        const text = pendingText.current;
        pendingText.current = null;
        updateModeConfig('text', {text});
    }, [updateModeConfig]);
    useEffect(() => flushText, [flushText]);

    const onChangeText = (text: string) => {
        setDraft(text);
        pendingText.current = text;
        if (syncTimer.current) clearTimeout(syncTimer.current);
        syncTimer.current = setTimeout(flushText, TEXT_SYNC_DELAY_MS);
    };

    const isBlank = isBlankText(draft);
    const unsupported = unsupportedCharacters(draft);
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
            beforeSave={flushText}
        >
            <ThemedTextInput
                label={t('modes.textScreen.yourText')}
                value={draft}
                onChangeText={onChangeText}
                onBlur={flushText}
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