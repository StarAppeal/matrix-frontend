import {Tabs} from 'expo-router';
import React from "react";
import {Platform, View} from "react-native";
import {Feather} from "@expo/vector-icons";
import {useTheme} from "@/src/stores";
import AuthenticatedWrapper from "@/src/components/AuthenticatedWrapper";
import SideNav from "@/src/components/SideNav";
import {useIsWide} from "@/src/hooks/useIsWide";
import {useRefreshOnForeground} from "@/src/hooks/useRefreshOnForeground";
import { useTranslation } from "react-i18next";
import GuestBanner from "@/src/components/GuestBanner";


export default function TabLayout() {
    const theme = useTheme();
    const {t} = useTranslation();
    // Desktop gets a sidebar instead of a bottom bar
    const isWide = useIsWide();
    useRefreshOnForeground();

    return (
        <AuthenticatedWrapper>
            <View className="flex-1">
                <GuestBanner/>
                <Tabs
                    tabBar={isWide ? (props) => <SideNav {...props}/> : undefined}
                    screenOptions={{
                        // Screens render their own title (Screen / ModeScreenLayout)
                        headerShown: false,
                        tabBarActiveTintColor: theme.colors.primary,
                        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
                        tabBarPosition: isWide ? 'left' : 'bottom',
                        tabBarLabelStyle: {fontSize: 11, fontWeight: '600'},
                        tabBarStyle: {
                            backgroundColor: theme.colors.surface,
                            borderTopColor: theme.colors.outlineVariant,
                            elevation: 0,
                            // Web has no safe-area inset here, and the default height clips the labels
                            ...(Platform.OS === 'web' ? {height: 64, paddingTop: 4, paddingBottom: 4} : null),
                        },
                    }}
                >
                    <Tabs.Screen
                        name="index"
                        options={{
                            title: t('tabs.home', 'Home'),
                            tabBarIcon: ({color}) => <Feather size={22} name="home" color={color as string}/>,
                        }}
                    />

                    <Tabs.Screen
                        name="modes"
                        options={{
                            title: t('tabs.modes', 'Modes'),
                            // Leaving the tab resets its stack, so returning (e.g. Home -> "Choose mode")
                            // lands on the overview instead of stacking a second one on top of a mode screen
                            popToTopOnBlur: true,
                            tabBarIcon: ({color}) => <Feather size={22} name="grid" color={color as string}/>,
                        }}
                    />

                    <Tabs.Screen
                        name="devices"
                        options={{
                            title: t('tabs.devices', 'Devices'),
                            tabBarIcon: ({color}) => <Feather size={22} name="monitor" color={color as string}/>,
                        }}
                    />

                    <Tabs.Screen
                        name="settings"
                        options={{
                            title: t('tabs.settings', 'Settings'),
                            tabBarIcon: ({color}) => <Feather size={22} name="settings" color={color as string}/>,
                        }}
                    />

                </Tabs>
            </View>
        </AuthenticatedWrapper>
    );
}