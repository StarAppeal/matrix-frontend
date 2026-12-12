import React, { useEffect, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import Head from "expo-router/head";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import Screen from "@/src/components/Screen";
import Card from "@/src/components/Card";
import Banner from "@/src/components/Banner";
import IconButton from "@/src/components/IconButton";
import LanguageSwitcher from "@/src/components/LanguageSwitcher";
import LegalLinks, { PrivacyLink } from "@/src/components/LegalLinks";
import PixelBitmap from "@/src/components/PixelBitmap";
import PixelWordmark from "@/src/components/PixelWordmark";
import ThemedButton from "@/src/components/themed/ThemedButton";
import DemoMatrix from "@/src/components/landing/DemoMatrix";
import LandingVideo, { hasLandingVideo } from "@/src/components/landing/LandingVideo";
import { PIXEL_ICONS } from "@/src/components/landing/pixelIcons";
import { useAuth, useAuthStore } from "@/src/stores/authStore";
import { useThemeStore } from "@/src/stores/themeStore";
import { isGuestAccessEnabled } from "@/src/utils/guestSession";
import { openMailto } from "@/src/utils/openUrl";
import { restService } from "@/src/services/RestService";

export const INTEREST_EMAIL = "interest@starappeal.tech";

const FEATURES = ["setup", "modes", "api", "virtual"] as const;

// Free on the background instead of in a card: cards are kept for the sections where you do something
type FeatureProps = { icon: string[]; title: string; text: string; first: boolean; link?: { title: string; onPress: () => void } };

function Feature({ icon, title, text, first, link }: FeatureProps) {
    return (
        <View className={`flex-1 gap-4 ${first ? "" : "border-t border-outline dark:border-outline-dark pt-8 md:border-t-0 md:pt-0"}`}>
            <PixelBitmap rows={icon} pixel={3} />
            <View className="gap-1">
                <Text className="text-base font-semibold text-onSurface dark:text-onSurface-dark">{title}</Text>
                <Text className="text-sm leading-6 text-muted dark:text-muted-dark">{text}</Text>
            </View>
            {link ? (
                <View className="self-start -ml-2">
                    <ThemedButton mode="text" icon="arrow-right" compact className="my-0" title={link.title} onPress={link.onPress} />
                </View>
            ) : null}
        </View>
    );
}

function Header() {
    const { t } = useTranslation();
    const router = useRouter();
    const isDark = useThemeStore((s) => s.isDark);
    const toggleTheme = useThemeStore((s) => s.toggleTheme);

    return (
        <View className="flex-row items-center justify-between gap-4">
            <PixelWordmark pixel={3} accessibilityLabel={t("login.title")} />
            <View className="flex-row items-center gap-2">
                {/* too wide for the header on phones; there the API feature below links the page */}
                <View className="hidden sm:flex">
                    <ThemedButton mode="text" icon="code-tags" compact className="my-0" title={t("landing.developers")} onPress={() => router.push("/developers")} />
                </View>
                <LanguageSwitcher />
                <IconButton
                    icon={isDark ? "sun" : "moon"}
                    label={isDark ? t("settings.appearance.lightMode") : t("settings.appearance.darkMode")}
                    onPress={toggleTheme}
                />
            </View>
        </View>
    );
}

export default function LandingScreen() {
    const { t } = useTranslation();
    const router = useRouter();
    const { isAuthenticated, loginAsGuest, error } = useAuth(
        useShallow((s) => ({ isAuthenticated: s.isAuthenticated, loginAsGuest: s.loginAsGuest, error: s.error }))
    );
    const [startingGuest, setStartingGuest] = useState(false);
    const [guestFailed, setGuestFailed] = useState(false);
    const guestAccess = isGuestAccessEnabled() && !isAuthenticated;
    const matrixSize = useWindowDimensions().width < 400 ? "w-64 h-64" : "w-72 h-72 md:w-96 md:h-96";
    // The video of the real matrix is the strongest picture, so it takes the top spot and the
    // recorded virtual matrix moves into its own section further down
    const withVideo = hasLandingVideo();
    const features = withVideo ? FEATURES.filter((key) => key !== "virtual") : FEATURES;

    const startGuest = async () => {
        if (startingGuest) return;
        setStartingGuest(true);
        setGuestFailed(false);
        try {
            await loginAsGuest();
            if (useAuthStore.getState().isAuthenticated) {
                router.replace("/");
            } else {
                setGuestFailed(true);
            }
        } finally {
            setStartingGuest(false);
        }
    };

    useEffect(() => {
        restService.reportUsage("landing_view");
    }, []);

    const tryLiveButton = (
        <ThemedButton
            mode="contained"
            icon="play-circle-outline"
            title={t("guest.tryLive")}
            onPress={startGuest}
            loading={startingGuest}
            disabled={startingGuest}
        />
    );

    const mailInterest = () => {
        restService.reportUsage("interest_click");
        openMailto(`mailto:${INTEREST_EMAIL}?subject=${encodeURIComponent(t("landing.interest.subject"))}`);
    };

    return (
        <Screen width="wide">
            <Head>
                <title>{t("landing.pageTitle")}</title>
                <meta name="description" content={t("landing.metaDescription")} />
            </Head>

            <View className="gap-12 md:gap-16">
                <Header />

                <View className="gap-6">
                    <Text accessibilityRole="header" className="text-2xl sm:text-3xl md:text-4xl font-display text-onSurface dark:text-onSurface-dark">
                        {t("landing.title")}
                    </Text>
                    {/* Reversed on phones, so the video comes right below the title. One video element for both
                        layouts: a second, hidden one would load its poster twice and confuse lookups by label. */}
                    <View className={`${withVideo ? "flex-col-reverse" : "flex-col"} md:flex-row items-center gap-6 md:gap-10`}>
                        <View className="flex-1 w-full gap-4">
                            <Text className="text-sm md:text-base leading-6 md:leading-7 text-muted dark:text-muted-dark">{t("landing.problem")}</Text>
                            <Text className="text-sm md:text-base leading-6 md:leading-7 text-onSurface dark:text-onSurface-dark">{t("landing.solution")}</Text>

                            <View className="flex-row flex-wrap gap-x-3">
                                {guestAccess ? tryLiveButton : null}
                                <ThemedButton
                                    mode={guestAccess ? "outlined" : "contained"}
                                    title={isAuthenticated ? t("landing.openApp") : t("login.submit")}
                                    onPress={() => router.push(isAuthenticated ? "/" : "/login")}
                                />
                            </View>

                            {guestFailed && error ? <Banner message={error.message || t("login.failed")} /> : null}

                            {guestAccess ? (
                                <Text className="text-xs text-muted dark:text-muted-dark">
                                    {t("landing.tryNote")} {t("guest.privacy")} <PrivacyLink>{t("legal.privacyMore")}</PrivacyLink>
                                </Text>
                            ) : null}
                        </View>

                        {withVideo ? (
                            <View className="w-full md:w-7/12">
                                <LandingVideo />
                            </View>
                        ) : (
                            <DemoMatrix className={matrixSize} />
                        )}
                    </View>
                </View>

                <View className="flex-col md:flex-row gap-8 md:gap-10">
                    {features.map((key, i) => (
                        <Feature
                            key={key}
                            icon={PIXEL_ICONS[key]}
                            title={t(`landing.features.${key}.title`)}
                            text={t(`landing.features.${key}.text`)}
                            first={i === 0}
                            link={key === "api" ? { title: t("landing.features.api.link"), onPress: () => router.push("/developers") } : undefined}
                        />
                    ))}
                </View>

                {withVideo ? (
                    <Card>
                        <View className="flex-col md:flex-row items-center gap-8">
                            <DemoMatrix className="w-64 h-64" />
                            <View className="flex-1 w-full gap-3">
                                <Text accessibilityRole="header" className="text-base font-semibold text-onSurface dark:text-onSurface-dark">
                                    {t("landing.features.virtual.title")}
                                </Text>
                                <Text className="text-sm leading-6 text-muted dark:text-muted-dark">
                                    {t("landing.features.virtual.text")}
                                </Text>
                                {guestAccess ? <View className="self-start">{tryLiveButton}</View> : null}
                            </View>
                        </View>
                    </Card>
                ) : null}

                <Card title={t("landing.interest.title")} description={t("landing.interest.text")}>
                    <View className="self-start">
                        <ThemedButton
                            mode="outlined"
                            icon="email-outline"
                            title={t("landing.interest.button")}
                            onPress={mailInterest}
                        />
                    </View>
                </Card>

                <LegalLinks />
            </View>
        </Screen>
    );
}
