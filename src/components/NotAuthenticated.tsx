import React from "react";
import ThemedBackground from "@/src/components/themed/ThemedBackground";
import ThemedParagraph from "@/src/components/themed/ThemedParagraph";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { useRouter } from "expo-router";

export default function NotAuthenticated() {
    const router = useRouter();
    return (
        <ThemedBackground>
            <ThemedParagraph>
                You are not authenticated. Please log in to view this content.
            </ThemedParagraph>
            <ThemedButton mode="outlined" onPress={() => router.push("/login")} title={"Login"} />
        </ThemedBackground>
    );
}
