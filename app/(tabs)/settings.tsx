import ThemedHeader from "@/src/components/themed/ThemedHeader";
import React, { useState } from "react";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ChangePasswordFeature from "@/src/components/ChangePasswordFeature";
import ThemeToggleButton from "@/src/components/ThemeToggleButton";
import { restService, LocationResult } from "@/src/services/RestService";
import CustomModal from "@/src/components/themed/CustomModal";
import { useAuth } from "@/src/stores/authStore";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {useShallow} from "zustand/react/shallow";
import { useColors } from "@/src/hooks/useColors";

export default function SettingsScreen() {
    const { authenticatedUser, logout, refreshUser } = useAuth(useShallow((s) => ({
        authenticatedUser: s.authenticatedUser,
        logout: s.logout,
        refreshUser: s.refreshUser,
    })));
    const router = useRouter();
    const { t } = useTranslation();
    const { colors } = useColors();

    const [locationQuery, setLocationQuery] = useState("");
    const[locationResults, setLocationResults] = useState<LocationResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
    const[hoveredLocation, setHoveredLocation] = useState<LocationResult | null>(null);

    const [lastFmInput, setLastFmInput] = useState("");
    const[isLastFmLoading, setIsLastFmLoading] = useState(false);
    const[lastFmError, setLastFmError] = useState("");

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
                setLastFmError(res.data.message || t('settings.lastFm.userNotFound'));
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
                setLocationResults(res.data.locations ||[]);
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
        setHoveredLocation(null);
        setLocationQuery("");
    };

    return (
        <ThemedBackground>
            <View className="flex-1 gap-6">
                <ThemedHeader>
                    {t('settings.title')}
                </ThemedHeader>

                <View className="bg-surface dark:bg-surface-dark rounded-xl p-5">
                    <View className="flex-row items-center justify-between">
                        <View>
                            <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-1">
                                {t('settings.location.title')}
                            </Text>
                            <Text className="text-sm text-muted dark:text-muted-dark">
                                {authenticatedUser?.location?.name ? t('settings.location.current', { name: authenticatedUser.location.name }) : t('settings.location.notSet')}
                            </Text>
                        </View>
                        <Pressable
                            onPress={() => setIsLocationModalVisible(true)}
                            className="px-3 py-2 rounded-lg border border-outlineStrong dark:border-outlineStrong-dark"
                        >
                            <Text className="text-accent dark:text-accent-dark font-semibold">{t('settings.location.edit')}</Text>
                        </Pressable>
                    </View>
                </View>

                <View className="bg-surface dark:bg-surface-dark rounded-xl p-5">
                    <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-4">
                        {t('settings.appearance.title')}
                    </Text>
                    <View className="flex-row items-center justify-between">
                        <Text className="text-sm text-muted dark:text-muted-dark">
                            {t('settings.appearance.darkMode')}
                        </Text>
                        <ThemeToggleButton />
                    </View>
                </View>

                <View className="bg-surface dark:bg-surface-dark rounded-xl p-5">
                    <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-4">
                        {t('settings.account.title')}
                    </Text>
                    <View className="gap-3">
                        <ChangePasswordFeature />
                    </View>
                </View>

                <View className="bg-surface dark:bg-surface-dark rounded-xl p-5">
                    <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark mb-4">
                        {t('settings.lastFm.title')}
                    </Text>

                    <View className="gap-3">
                        {authenticatedUser?.lastFmUsername ? (
                            <View>
                                <Text className="text-sm text-onSurface dark:text-onSurface-dark mb-3">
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
                                <Text className="text-sm text-muted dark:text-muted-dark mb-2">
                                    {t('settings.lastFm.description')}
                                </Text>

                                <TextInput
                                    className="bg-surface dark:bg-surface-dark text-onSurface dark:text-onSurface-dark border border-outlineStrong dark:border-outlineStrong-dark rounded-lg px-3 py-2 mb-2"
                                    placeholder={t('settings.lastFm.placeholder')}
                                    placeholderTextColor={colors.muted}
                                    value={lastFmInput}
                                    onChangeText={(text) => {
                                        setLastFmInput(text);
                                        setLastFmError("");
                                    }}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />

                                {lastFmError ? (
                                    <Text className="text-error dark:text-error-dark text-xs mb-2">{lastFmError}</Text>
                                ) : null}

                                <ThemedButton
                                    mode="contained"
                                    title={isLastFmLoading ? t('settings.lastFm.checking') : t('settings.lastFm.connect')}
                                    onPress={handleSaveLastFm}
                                    disabled={isLastFmLoading || !lastFmInput.trim()}
                                />
                            </View>
                        )}
                    </View>
                </View>

                <View className="mt-auto pb-4">
                    <ThemedButton
                        mode="outlined"
                        title={t('settings.logout')}
                        onPress={() => {
                            logout().then(() => {
                                router.replace("/login");
                            });
                        }}
                    />
                </View>

                <CustomModal
                    isVisible={isLocationModalVisible}
                    onClose={closeAndResetModal}
                >
                    <View className="p-4 rounded-xl bg-surface dark:bg-surface-dark max-w-md w-full self-center">
                        <View className="flex-row items-center justify-between mb-3">
                            <Text className="text-lg font-semibold text-onSurface dark:text-onSurface-dark">
                                {t('settings.locationModal.title')}
                            </Text>
                            <Pressable onPress={closeAndResetModal}>
                                <Text className="text-accent dark:text-accent-dark font-semibold">{t('common.close')}</Text>
                            </Pressable>
                        </View>

                        <TextInput
                            className="bg-surface dark:bg-surface-dark text-onSurface dark:text-onSurface-dark border border-outlineStrong dark:border-outlineStrong-dark rounded-lg px-3 py-2 mb-3"
                            placeholder={t('settings.locationModal.searchPlaceholder')}
                            placeholderTextColor={colors.muted}
                            value={locationQuery}
                            onChangeText={setLocationQuery}
                            onSubmitEditing={searchLocation}
                            returnKeyType="search"
                        />
                        <ThemedButton
                            mode="contained"
                            title={isSearching ? t('settings.locationModal.searching') : t('settings.locationModal.searchButton')}
                            onPress={searchLocation}
                            disabled={isSearching}
                        />

                        <ScrollView className="mt-4 max-h-64">
                            {locationResults.map((loc, idx) => (
                                <Pressable
                                    key={`${loc.name}-${idx}`}
                                    onPress={() => applyLocation(loc)}
                                    onHoverIn={() => setHoveredLocation(loc)}
                                    onHoverOut={() => setHoveredLocation(null)}
                                    className="border border-outline dark:border-outline-dark rounded-lg p-3 mb-2"
                                >
                                    <Text className="text-onSurface dark:text-onSurface-dark font-semibold">
                                        {loc.name}
                                    </Text>
                                    <Text className="text-xs text-muted dark:text-muted-dark">
                                        {loc.country ?? t('common.unknown')}{loc.state ? `, ${loc.state}` : ""}
                                    </Text>
                                </Pressable>
                            ))}
                        </ScrollView>

                        {locationResults.length > 0 && (
                            <View className="mt-3 p-3 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark">
                                <Text className="text-sm font-semibold text-onSurface dark:text-onSurface-dark mb-1">
                                    {t('settings.locationModal.details')}
                                </Text>
                                <Text className="text-xs text-muted dark:text-muted-dark">
                                    {hoveredLocation?.name ?? "—"}
                                </Text>
                                <Text className="text-xs text-muted dark:text-muted-dark">
                                    {hoveredLocation
                                        ? `${hoveredLocation.country ?? t('settings.locationModal.unknownCountry')}${hoveredLocation.state ? `, ${hoveredLocation.state}` : ""}`
                                        : "—"
                                    }
                                </Text>
                                <Text className="text-xs text-muted dark:text-muted-dark">
                                    {hoveredLocation
                                        ? t('settings.locationModal.coordinates', { lat: hoveredLocation.lat.toFixed(4), lon: hoveredLocation.lon.toFixed(4) })
                                        : t('settings.locationModal.hoverHint')
                                    }
                                </Text>
                            </View>
                        )}
                    </View>
                </CustomModal>
            </View>
        </ThemedBackground>
    );
}