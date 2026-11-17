import React from "react";
import { Platform } from "react-native";
import { Redirect } from "expo-router";
import LandingScreen from "@/src/components/landing/LandingScreen";

export default function WelcomeRoute() {
    // The landing page is for the web; the app goes straight to the login
    if (Platform.OS !== "web") return <Redirect href="/login" />;
    return <LandingScreen />;
}
