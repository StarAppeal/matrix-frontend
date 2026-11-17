import React, { useEffect } from "react";
import {useAuth} from "@/src/stores/authStore";
import {useThemeStore} from "@/src/stores/themeStore";
import * as SplashScreen from 'expo-splash-screen';
import { Redirect, usePathname } from "expo-router";
import { Platform } from "react-native";
import SplashScreenComponent from "@/src/components/SplashScreenComponent";
import {useShallow} from "zustand/react/shallow";

const AuthenticatedWrapper: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const {isAuthenticated, loading, authenticatedUser, isHydrated: authHydrated} = useAuth(useShallow((s) => ({
        isAuthenticated: s.isAuthenticated,
        loading: s.loading,
        authenticatedUser: s.authenticatedUser,
        isHydrated: s.isHydrated,
    })));
    const themeHydrated = useThemeStore((s) => s.isHydrated);
    const pathname = usePathname();

    useEffect(() => {
        if (authHydrated && themeHydrated && !loading) {
            SplashScreen.hideAsync().catch(() => {});
        }
    }, [authHydrated, themeHydrated, loading]);

    if (!authHydrated || !themeHydrated || loading || isAuthenticated === null) {
        return <SplashScreenComponent/>;
    }

    if (!isAuthenticated || !authenticatedUser) {
        // Visitors of the start page get the landing page; deep links and the native app go to the login
        return <Redirect href={Platform.OS === "web" && pathname === "/" ? "/welcome" : "/login"} />;
    }

    return <>{children}</>;
};

export default AuthenticatedWrapper;
