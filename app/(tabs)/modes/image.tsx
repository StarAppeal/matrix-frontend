import React, {useState} from "react";
import {View, ActivityIndicator, Text, TouchableOpacity, Linking} from "react-native";
import {ImagePickerSuccessResult} from "expo-image-picker";
import {MaterialIcons, Feather} from '@expo/vector-icons';
import {S3File, restService} from "@/src/services/RestService";
import {useColors} from "@/src/hooks/useColors";
import {useMatrixStore} from "@/src/stores";
import CustomImagePicker from "@/src/components/ImagePicker";
import ThemedButton from "@/src/components/themed/ThemedButton";
import CustomModal from "@/src/components/themed/CustomModal";
import ErrorMessage from "@/src/components/ErrorMessage";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import {ImageFitMode} from "@/src/model/User";
import {useTranslation} from "react-i18next";

// Must match the backend upload limit (multer fileSize)
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export default function ImageScreen() {
    const {t, i18n} = useTranslation();
    const [uploading, setUploading] = useState(false);
    const [files, setFiles] = useState<S3File[]>([]);
    const [showFiles, setShowFiles] = useState(false);
    const [loadingFiles, setLoadingFiles] = useState(false);
    const [deletingFile, setDeletingFile] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const {colors} =useColors();

    const updateModeConfig = useMatrixStore((s) => s.updateModeConfig);

    const fetchStoredFiles = async () => {
        setLoadingFiles(true);
        try {
            const response = await restService.getStoredFiles();
            if (response.ok && response.data) {
                setFiles(response.data);
                setShowFiles(true);
            }
        } catch (error) {
            console.error("Error fetching files:", error);
        } finally {
            setLoadingFiles(false);
        }
    };

    const onSuccess = async (result: ImagePickerSuccessResult) => {
        if (result.assets && result.assets.length > 0) {
            const selectedAsset = result.assets[0];
            try {
                setUploading(true);
                setActionError(null);
                const formData = new FormData();
                const fileBlob = ('file' in selectedAsset && selectedAsset.file) ?
                    selectedAsset.file as Blob :
                    await fetch(selectedAsset.uri).then(r => r.blob());

                if (fileBlob.size > MAX_UPLOAD_BYTES) {
                    setActionError(t('modes.imageScreen.fileTooLarge'));
                    return;
                }

                const fileName = selectedAsset.fileName || 'upload.jpg';
                formData.append('image', fileBlob, fileName);

                const response = await restService.uploadFile(formData);
                if (response.ok) {
                    fetchStoredFiles();
                } else if (response.data.status === 413) {
                    setActionError(t('modes.imageScreen.fileTooLarge'));
                } else {
                    setActionError(response.data.message || t('common.error'));
                }
            } catch (error) {
                console.error("Error uploading:", error);
                setActionError(t('common.connectionError'));
            } finally {
                setUploading(false);
            }
        }
    };

    const selectImageForMatrix = async (objectKey: string) => {
        try {
            const response = await restService.getFileUrl(objectKey, "matrix64");

            if (response.ok && response.data.url) {
                updateModeConfig('image', {
                    s3_key: objectKey,
                    image_url: response.data.url
                });
            }
        } catch (error) {
            console.error("Error setting image:", error);
        }
    };

    const viewFile = async (objectKey: string) => {
        try {
            const response = await restService.getFileUrl(objectKey);
            if (response.ok && response.data.url && await Linking.canOpenURL(response.data.url)) {
                await Linking.openURL(response.data.url);
            }
        } catch (error) {
            console.error("Error opening image:", error);
        }
    };

    const deleteFile = async (objectKey: string) => {
        setActionError(null);
        try {
            const response = await restService.deleteFile(objectKey);
            if (response.ok) {
                fetchStoredFiles();
            } else {
                setActionError(response.data?.message || t('common.error'));
            }
        } catch (error) {
            console.error("Error deleting file:", error);
            setActionError(t('common.connectionError'));
        }
    };

    const imageConfig = useMatrixStore((s) => s.matrixState.image);
    const [binaryBuffer, setBinaryBuffer] = useState<ArrayBuffer | null>(null);

    React.useEffect(() => {
        if (!imageConfig.s3_key) return;

        // Ignore responses that arrive after s3_key/fit changed again
        let cancelled = false;
        restService.getBinaryFrameFromS3("image", imageConfig.s3_key, imageConfig.fit).then(buffer => {
            if (!cancelled) {
                setBinaryBuffer(buffer);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [imageConfig.s3_key, imageConfig.fit]);

    const handleFitChange = (fit: ImageFitMode) => {
        updateModeConfig('image', { fit });
    };

    return (
        <ModeScreenLayout
            mode="image"
            title={t('modes.imageScreen.title')}
            subtitle={t('modes.imageScreen.subtitle')}
            icon="image"
            additionalBinaryPayload={binaryBuffer}
            settingsTitle={t('modes.imageScreen.settingsTitle')}
            settingsDescription={t('modes.imageScreen.settingsDescription')}
        >
            {uploading ? (
                <View className="justify-center items-center py-6">
                    <ActivityIndicator size="large" color={colors.primary}/>
                    <Text className="mt-4 text-base font-medium text-onSurface dark:text-onSurface-dark">
                        {t('modes.imageScreen.uploading')}
                    </Text>
                </View>
            ) : (
                <View>
                    <CustomImagePicker
                        onSuccess={onSuccess}
                        onFailure={(e) => console.error(e)}
                        onCanceled={() => {}}
                    />
                </View>
            )}

            {actionError && <ErrorMessage message={actionError} className="mt-2"/>}

            <View className="mt-4">
                <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark mb-2">
                    {t('modes.imageScreen.imageFit')}
                </Text>
                <ThemedSegmentedButtons
                    value={imageConfig.fit}
                    onValueChange={handleFitChange}
                    options={{
                        contain: t('modes.imageScreen.fitContain'),
                        cover: t('modes.imageScreen.fitCover'),
                        fill: t('modes.imageScreen.fitFill'),
                    }}
                />
            </View>

            <View className="mt-2">
                <ThemedButton
                    onPress={() => !showFiles ? fetchStoredFiles() : setShowFiles(false)}
                    title={showFiles ? t('modes.imageScreen.hideFiles') : t('modes.imageScreen.showFiles')}
                    mode={showFiles ? "outlined" : "contained"}
                    icon={showFiles ? "eye-off" : "folder"}
                />
            </View>

            {showFiles && (
                <View className="mt-2 border-t border-outline dark:border-outline-dark pt-4">
                    <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-3">
                        {t('modes.imageScreen.storedFiles')}
                    </Text>

                    {loadingFiles && (
                        <ActivityIndicator size="large" color={colors.primary} className="py-8"/>
                    )}

                    {!loadingFiles && files.length === 0 && (
                        <View
                            className="items-center py-8 bg-surfaceVariant dark:bg-surfaceVariant-dark rounded-lg">
                            <Text className="text-muted dark:text-muted-dark">{t('modes.imageScreen.noFiles')}</Text>
                        </View>
                    )}

                    {!loadingFiles && files.map((item) => (
                        <View key={item.key}
                              className="p-4 my-1.5 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark relative">
                            <View className="pr-36">
                                <Text className="font-semibold text-onSurface dark:text-onSurface-dark mb-1"
                                      numberOfLines={1}>
                                    {item.originalName}
                                </Text>
                                <Text className="text-xs text-muted dark:text-muted-dark">
                                    {(item.size / 1024).toFixed(1)} KB
                                    • {new Date(item.lastModified).toLocaleDateString(i18n.language)}
                                </Text>
                            </View>

                            <View className="flex-row absolute top-3 right-3 gap-2">
                                <TouchableOpacity
                                    className="w-10 h-10 rounded-lg justify-center items-center bg-surface dark:bg-surface-dark border border-outline dark:border-outline-dark"
                                    onPress={() => selectImageForMatrix(item.key)}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('modes.imageScreen.useOnMatrix')}
                                >
                                    <Feather name="check" size={20} color={colors.accent}/>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    className="w-10 h-10 rounded-lg justify-center items-center bg-surface dark:bg-surface-dark border border-outline dark:border-outline-dark"
                                    onPress={() => viewFile(item.key)}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('modes.imageScreen.viewFile')}
                                >
                                    <MaterialIcons name="visibility" size={20} color={colors.onSurface}/>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    className="w-10 h-10 rounded-lg justify-center items-center bg-surface dark:bg-surface-dark border border-outline dark:border-outline-dark"
                                    onPress={() => setDeletingFile(item.key)}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('common.delete')}
                                >
                                    <MaterialIcons name="delete" size={20} color={colors.error}/>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                </View>
            )}

            <CustomModal
                isVisible={!!deletingFile}
                onClose={() => setDeletingFile(null)}
            >
                <View className="w-full max-w-sm self-center rounded-xl bg-surface dark:bg-surface-dark p-6">
                    <Text
                        className="text-lg font-semibold text-center text-onSurface dark:text-onSurface-dark mb-2">{t('modes.imageScreen.deleteConfirmTitle')}</Text>
                    <Text className="text-sm text-center text-muted dark:text-muted-dark mb-6">{t('modes.imageScreen.deleteConfirmDescription')}</Text>
                    <View className="gap-2">
                        <ThemedButton onPress={() => {
                            if (deletingFile) {
                                deleteFile(deletingFile);
                                setDeletingFile(null);
                            }
                        }} title={t('common.yesDelete')} mode="contained" destructive/>
                        <ThemedButton onPress={() => setDeletingFile(null)} title={t('common.cancel')} mode="outlined"/>
                    </View>
                </View>
            </CustomModal>
        </ModeScreenLayout>
    );
}