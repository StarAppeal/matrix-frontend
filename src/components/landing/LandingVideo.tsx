import React, { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useColors } from "@/src/hooks/useColors";

// Not served by our own server: Cloudflare's CDN terms only allow video from its own storage (R2)
const mediaUrl = () => process.env.EXPO_PUBLIC_MEDIA_URL;

// Length of landing-*.mp4 (25.8 s, docs/video), rounded down like the player shows it
const DURATION = "0:25";

export const hasLandingVideo = () => !!mediaUrl();

/**
 * Web only, like the landing page. Before playing only the poster loads; the play button starts the
 * video with sound and hands over to the native controls.
 */
export default function LandingVideo() {
    const { t, i18n } = useTranslation();
    const { colors } = useColors();
    const video = useRef<HTMLVideoElement>(null);
    const [started, setStarted] = useState(false);

    if (!hasLandingVideo()) return null;

    const lang = i18n.language === "de" ? "de" : "en";
    return (
        <View className="w-full rounded-2xl overflow-hidden bg-black shadow-2xl border border-outline dark:border-outline-dark">
            <video
                key={lang}
                ref={video}
                src={`${mediaUrl()}/landing-${lang}.mp4`}
                poster={`/video/poster-${lang}.jpg`}
                aria-label={t("landing.videoLabel")}
                className="w-full block"
                style={{ aspectRatio: "16 / 9" }}
                controls={started}
                onPlay={() => setStarted(true)}
                playsInline
                preload="none"
            />
            {!started ? (
                <Pressable
                    onPress={() => video.current?.play().catch(() => setStarted(true))}
                    accessibilityRole="button"
                    accessibilityLabel={t("landing.videoPlay")}
                    // The poster shows the matrix on the left and a title on the right: the button sits below the title
                    className="absolute inset-0 items-end justify-end p-3 sm:p-4 md:p-6 hover:opacity-90"
                >
                    <View className="flex-row items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 sm:pl-2 sm:pr-5 sm:py-2 bg-primary shadow-xl">
                        <View className="w-8 h-8 sm:w-9 sm:h-9 rounded-full items-center justify-center bg-onPrimary/10">
                            <Feather name="play" size={18} color={colors.onPrimary} style={{ marginLeft: 2 }} />
                        </View>
                        {/* Phones: only the length, so the button covers less of the matrix */}
                        <Text className="hidden sm:flex text-sm font-semibold text-onPrimary">{t("landing.videoPlay")} ·</Text>
                        <Text className="text-sm font-semibold text-onPrimary">{DURATION}</Text>
                    </View>
                </Pressable>
            ) : null}
        </View>
    );
}
