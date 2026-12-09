import React, {useEffect, useRef, useState} from "react";
import {Text, TextInputInstance, View, useWindowDimensions} from "react-native";

import ThemedBackground from "../src/components/themed/ThemedBackground";
import PixelWordmark from "@/src/components/PixelWordmark";
import ThemedButton from "../src/components/themed/ThemedButton";
import ThemedTextInput from "../src/components/themed/ThemedTextInput";

import {useAuth} from "@/src/stores/authStore";
import {useRouter} from "expo-router";
import {useTranslation} from "react-i18next";
import IconButton from "@/src/components/IconButton";
import {useThemeStore} from "@/src/stores/themeStore";
import PasswordInput from "@/src/components/PasswordInput";
import ThemedCheckbox from "@/src/components/themed/ThemedCheckbox";
import Banner from "@/src/components/Banner";
import {useShallow} from "zustand/react/shallow";
import {isGuestAccessEnabled} from "@/src/utils/guestSession";
import LegalLinks, {PrivacyLink} from "@/src/components/LegalLinks";
import PageTitle from "@/src/components/PageTitle";

export default function LoginScreen() {
    const {isAuthenticated, login, loginAsGuest, error} = useAuth(useShallow((s) => ({
        isAuthenticated: s.isAuthenticated,
        login: s.login,
        loginAsGuest: s.loginAsGuest,
        error: s.error,
    })));
    const router = useRouter();
    const {t} = useTranslation();
    const isDark = useThemeStore((s) => s.isDark);
    const toggleTheme = useThemeStore((s) => s.toggleTheme);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [stayLoggedIn, setStayLoggedIn] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [missingFields, setMissingFields] = useState(false);
    const passwordRef = useRef<TextInputInstance | null>(null);
    // At 5px the wordmark is 323px wide and overflows phones narrower than ~360px
    const wordmarkPixel = useWindowDimensions().width < 400 ? 4 : 5;

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/");
        }
    }, [isAuthenticated, router]);

    const onLoginPressed = async () => {
        if (submitting) return;
        if (!username.trim() || !password) {
            setMissingFields(true);
            return;
        }
        setMissingFields(false);
        setSubmitting(true);
        try {
            await login(username, password, stayLoggedIn);
        } finally {
            setSubmitting(false);
        }
    };

    const onGuestPressed = async () => {
        if (submitting) return;
        setMissingFields(false);
        setSubmitting(true);
        try {
            await loginAsGuest();
        } finally {
            setSubmitting(false);
        }
    };

    const isFieldError = error?.field === "username" || error?.field === "password";

    return (
        <ThemedBackground>
            <PageTitle title={t('login.submit')} />

            <View className="flex-1 justify-center w-full max-w-sm self-center px-4 py-8">
                <View className="items-center mb-10">
                    <PixelWordmark pixel={wordmarkPixel} accessibilityLabel={t('login.title')} />
                </View>

                <View className="bg-surface dark:bg-surface-dark rounded-xl p-6 border border-outline dark:border-outline-dark">
                    <ThemedTextInput
                        label={t('login.username')}
                        returnKeyType="next"
                        value={username}
                        onChangeText={(value) => {
                            setUsername(value);
                            setMissingFields(false);
                        }}
                        // Enter moves on to the password instead of dropping the focus
                        submitBehavior="submit"
                        blurOnSubmit={false}
                        onSubmitEditing={() => passwordRef.current?.focus()}
                        error={!!error && error?.field === "username"}
                        errorText={error?.message}
                        autoCapitalize="none"
                    />

                    <PasswordInput
                        label={t('login.password')}
                        ref={passwordRef}
                        returnKeyType="done"
                        value={password}
                        onChangeText={(value) => {
                            setPassword(value);
                            setMissingFields(false);
                        }}
                        onSubmitEditing={onLoginPressed}
                        error={!!error && error?.field === "password"}
                        errorText={error?.message}
                        autoComplete="password"
                    />

                    <ThemedCheckbox
                        label={t('login.stayLoggedIn')}
                        description={t('login.stayLoggedInDescription')}
                        value={stayLoggedIn}
                        onValueChange={setStayLoggedIn}
                    />

                    {missingFields ? (
                        <Banner message={t('login.fillAllFields')} className="mt-2"/>
                    ) : error && !isFieldError && (
                        <Banner message={error.message || t('login.failed')} className="mt-2"/>
                    )}

                    <ThemedButton
                        mode="contained"
                        onPress={onLoginPressed}
                        title={t('login.submit')}
                        className="mt-4"
                        disabled={submitting}
                        loading={submitting}
                    />
                </View>

                {isGuestAccessEnabled() ? (
                    <View className="mt-6 items-center gap-2">
                        <ThemedButton
                            mode="outlined"
                            icon="play-circle-outline"
                            onPress={onGuestPressed}
                            title={t('guest.tryLive')}
                            disabled={submitting}
                            className="w-full"
                        />
                        <Text className="text-xs text-center text-muted dark:text-muted-dark">
                            {t('guest.privacy')} <PrivacyLink>{t('legal.privacyMore')}</PrivacyLink>
                        </Text>
                    </View>
                ) : null}

                <View className="items-center mt-8">
                    <IconButton
                        icon={isDark ? "sun" : "moon"}
                        // Names the theme the button switches to, matching the icon
                        label={isDark ? t('settings.appearance.lightMode') : t('settings.appearance.darkMode')}
                        onPress={toggleTheme}
                    />
                </View>

                <View className="mt-6">
                    <LegalLinks />
                </View>
            </View>
        </ThemedBackground>
    );
}
