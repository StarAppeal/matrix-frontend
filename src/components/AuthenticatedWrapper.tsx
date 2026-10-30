import React, { useEffect } from "react";
import {useAuth} from "@/src/stores/authStore";
import {useThemeStore} from "@/src/stores/themeStore";
import NotAuthenticated from "@/src/components/NotAuthenticated";
import * as SplashScreen from 'expo-splash-screen';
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

    useEffect(() => {
        if (authHydrated && themeHydrated && !loading) {
            SplashScreen.hideAsync().catch(() => {});
        }
    }, [authHydrated, themeHydrated, loading]);

    if (!authHydrated || !themeHydrated || loading || isAuthenticated === null) {
        return <SplashScreenComponent/>;
    }

    if (!isAuthenticated || !authenticatedUser) {
        return <NotAuthenticated />;
    }

    return <>{children}</>;
};

export default AuthenticatedWrapper;
