import React, { useState } from "react";
import Screen from "@/src/components/Screen";
import LanguageSwitcher from "@/src/components/LanguageSwitcher";
import ChangePasswordFeature from "@/src/components/ChangePasswordFeature";
import ApiKeysFeature from "@/src/components/ApiKeysFeature";
import Card from "@/src/components/Card";
import SwitchRow from "@/src/components/SwitchRow";
import DialogCard from "@/src/components/DialogCard";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import { restService, LocationResult } from "@/src/services/RestService";
import CustomModal from "@/src/components/themed/CustomModal";
import { useAuth } from "@/src/stores/authStore";
import { View, Text, Pressable, ScrollView } from "react-native";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {useShallow} from "zustand/react/shallow";
import { useThemeStore } from "@/src/stores/themeStore";
import { apiErrorMessage } from '@/src/i18n/apiError';
import { isGuestUser } from "@/src/model/User";
import LegalLinks from "@/src/components/LegalLinks";

export default function SettingsScreen() {
    const { authenticatedUser, logout, refreshUser } = useAuth(useShallow((s) => ({
        authenticatedUser: s.authenticatedUser,
        logout: s.logout,
        refreshUser: s.refreshUser,
    })));
    const router = useRouter();
    const { t } = useTranslation();
    // Credentials, Last.fm and key management are closed to guests (the backend answers 403)
    const isGuest = isGuestUser(authenticatedUser);
    const isDark = useThemeStore((s) => s.isDark);
    const toggleTheme = useThemeStore((s) => s.toggleTheme);

    const [locationQuery, setLocationQuery] = useState("");
    const [locationResults, setLocationResults] = useState<LocationResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);

    const [lastFmInput, setLastFmInput] = useState("");
    const [isLastFmLoading, setIsLastFmLoading] = useState(false);
    const [lastFmError, setLastFmError] = useState("");

    const handleSaveLastFm = async () => {
        if (!lastFmInput.trim()) return;
        setIsLastFmLoading(true);
        setLastFmError("");

        try {
            const res = await restService.updateLastFmUsername(lastFmInput.trim());
            if (res.ok) {
                await refreshUser();
                setLastFmInput("");
            } else {
                setLastFmError(apiErrorMessage(res.data, t('settings.lastFm.userNotFound')));
            }
        } catch (e) {
            console.error("Error saving Last.fm:", e);
            setLastFmError(t('settings.lastFm.networkError'));
        } finally {
            setIsLastFmLoading(false);
        }
    };

    const handleRemoveLastFm = async () => {
        setIsLastFmLoading(true);
        try {
            const res = await restService.removeLastFmUsername();
            if (res.ok) {
                await refreshUser();
            }
        } catch (e) {
            console.error("Error removing Last.fm:", e);
        } finally {
            setIsLastFmLoading(false);
        }
    };

    const searchLocation = async () => {
        if (!locationQuery.trim()) return;
        setIsSearching(true);
        try {
            const res = await restService.searchLocations(locationQuery.trim());
            if (res.ok) {
                setLocationResults(res.data.locations || []);
            }
        } catch (e) {
            console.error("Location search failed", e);
        } finally {
            setIsSearching(false);
        }
    };

    const applyLocation = async (loc: LocationResult) => {
        try {
            await restService.updateSelfLocation({ name: loc.name, lat: loc.lat, lon: loc.lon });
            await refreshUser();
            closeAndResetModal();
        } catch (e) {
            console.error("Location update failed", e);
        }
    };

    const closeAndResetModal = () => {
        setIsLocationModalVisible(false);
        setLocationResults([]);
        setLocationQuery("");
    };

    return (
        <Screen title={t('settings.title')}>
            <Card
                title={t('settings.location.title')}
                description={authenticatedUser?.location?.name ? t('settings.location.current', { name: authenticatedUser.location.name }) : t('settings.location.notSet')}
                action={
                    <ThemedButton
                        mode="outlined"
                        compact
                        className="my-0"
                        title={t('settings.location.edit')}
                        onPress={() => setIsLocationModalVisible(true)}
                    />
                }
            />

            <Card title={t('settings.appearance.title')}>
                <SwitchRow
                    label={t('settings.appearance.darkMode')}
                    value={isDark}
                    onValueChange={toggleTheme}
                />
                <View className="flex-row items-center justify-between">
                    <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark">
                        {t('settings.appearance.language')}
                    </Text>
                    <LanguageSwitcher />
                </View>
            </Card>

            {isGuest ? null : (
            <Card title={t('settings.account.title')}>
                <ChangePasswordFeature />
            </Card>
            )}

            {isGuest ? null : (
            <Card
                title={t('settings.lastFm.title')}
                description={authenticatedUser?.lastFmUsername ? undefined : t('settings.lastFm.description')}
            >
                {authenticatedUser?.lastFmUsername ? (
                    <View className="gap-1">
                        <Text className="text-sm text-onSurface dark:text-onSurface-dark">
                            {t('settings.lastFm.connectedAs')} <Text className="font-semibold text-accent dark:text-accent-dark">{authenticatedUser.lastFmUsername}</Text>
                        </Text>
                        <ThemedButton
                            mode="outlined"
                            title={isLastFmLoading ? t('settings.lastFm.disconnecting') : t('settings.lastFm.disconnect')}
                            onPress={handleRemoveLastFm}
                            disabled={isLastFmLoading}
                        />
                    </View>
                ) : (
                    <View>
                        <ThemedTextInput
                            label={t('settings.lastFm.placeholder')}
                            value={lastFmInput}
                            onChangeText={(text) => {
                                setLastFmInput(text);
                                setLastFmError("");
                            }}
                            error={!!lastFmError}
                            errorText={lastFmError}
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="done"
                            onSubmitEditing={handleSaveLastFm}
                            className="my-0"
                        />
                        <ThemedButton
                            mode="contained"
                            title={isLastFmLoading ? t('settings.lastFm.checking') : t('settings.lastFm.connect')}
                            onPress={handleSaveLastFm}
                            disabled={isLastFmLoading || !lastFmInput.trim()}
                            className="mt-3"
                        />
                    </View>
                )}
            </Card>
            )}

            {isGuest ? null : (
            <Card title={t('settings.apiKeys.title')} description={t('settings.apiKeys.description')}>
                <ApiKeysFeature />
            </Card>
            )}

            <View className="mt-auto pt-4">
                <ThemedButton
                    mode="outlined"
                    title={t('settings.logout')}
                    onPress={() => {
                        logout().then(() => {
                            router.replace("/login");
                        });
                    }}
                />
                <View className="mt-4">
                    <LegalLinks />
                </View>
            </View>

            <CustomModal
                isVisible={isLocationModalVisible}
                onClose={closeAndResetModal}
            >
                <DialogCard
                    title={t('settings.locationModal.title')}
                    actions={<ThemedButton mode="text" title={t('common.close')} onPress={closeAndResetModal} />}
                >
                    <View className="flex-row items-center gap-2">
                        <View className="flex-1">
                            <ThemedTextInput
                                label={t('settings.locationModal.searchPlaceholder')}
                                value={locationQuery}
                                onChangeText={setLocationQuery}
                                onSubmitEditing={searchLocation}
                                returnKeyType="search"
                                autoFocus
                                className="my-0"
                            />
                        </View>
                        <ThemedButton
                            mode="contained"
                            title={isSearching ? t('settings.locationModal.searching') : t('settings.locationModal.searchButton')}
                            onPress={searchLocation}
                            disabled={isSearching || !locationQuery.trim()}
                            className="my-0"
                        />
                    </View>

                    {locationResults.length > 0 ? (
                        <ScrollView className="mt-4 max-h-72">
                            <View className="gap-2">
                                {locationResults.map((loc, idx) => (
                                    <Pressable
                                        key={`${loc.name}-${idx}`}
                                        onPress={() => applyLocation(loc)}
                                        accessibilityRole="button"
                                        className="rounded-lg p-3 bg-surfaceVariant dark:bg-surfaceVariant-dark hover:bg-accentContainer dark:hover:bg-accentContainer-dark active:opacity-80"
                                    >
                                        <Text className="text-sm text-onSurface dark:text-onSurface-dark font-semibold">
                                            {loc.name}
                                        </Text>
                                        <Text className="text-xs text-muted dark:text-muted-dark mt-0.5">
                                            {loc.country ?? t('settings.locationModal.unknownCountry')}{loc.state ? `, ${loc.state}` : ""}
                                            {" · "}
                                            <Text className="font-mono">{loc.lat.toFixed(2)}, {loc.lon.toFixed(2)}</Text>
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    ) : null}
                </DialogCard>
            </CustomModal>
        </Screen>
    );
}
