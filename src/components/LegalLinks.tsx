import React from "react";
import { Text, View } from "react-native";
import { Href, Link } from "expo-router";
import { useTranslation } from "react-i18next";

// asChild so NativeWind styles our own Text; on web Link still renders a real <a href>
function TextLink({ href, className, children }: { href: Href; className: string; children: string }) {
    return (
        <Link href={href} asChild>
            <Text accessibilityRole="link" className={`underline ${className}`}>
                {children}
            </Text>
        </Link>
    );
}

export default function LegalLinks() {
    const { t } = useTranslation();
    const className = "text-xs text-muted dark:text-muted-dark";
    return (
        <View className="flex-row justify-center gap-4">
            <TextLink href="/imprint" className={className}>
                {t("legal.imprint")}
            </TextLink>
            <TextLink href="/privacy" className={className}>
                {t("legal.privacy")}
            </TextLink>
        </View>
    );
}

export function PrivacyLink({ children, className = "" }: { children: string; className?: string }) {
    return (
        <TextLink href="/privacy" className={className}>
            {children}
        </TextLink>
    );
}
