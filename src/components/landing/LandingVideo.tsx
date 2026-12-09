import React from "react";
import { useTranslation } from "react-i18next";
import Card from "@/src/components/Card";

/** Web only, like the landing page. The video loads on play, before that only the poster. */
export default function LandingVideo() {
    const { t, i18n } = useTranslation();
    // Not served by our own server: Cloudflare's CDN terms only allow video from its own storage (R2)
    const mediaUrl = process.env.EXPO_PUBLIC_MEDIA_URL;
    if (!mediaUrl) return null;

    const lang = i18n.language === "de" ? "de" : "en";
    return (
        <Card title={t("landing.videoTitle")}>
            <video
                key={lang}
                src={`${mediaUrl}/landing-${lang}.mp4`}
                poster={`/video/poster-${lang}.jpg`}
                aria-label={t("landing.videoLabel")}
                className="w-full rounded-lg"
                style={{ aspectRatio: "16 / 9" }}
                controls
                playsInline
                preload="none"
            />
        </Card>
    );
}
