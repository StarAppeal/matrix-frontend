import {Tabs} from 'expo-router';
import React from "react";
import {Feather} from "@expo/vector-icons";
import {useTheme} from "@/src/stores";
import AuthenticatedWrapper from "@/src/components/AuthenticatedWrapper";
import { useTranslation } from "react-i18next";


export default function TabLayout() {
    const theme = useTheme();
    const {t} = useTranslation();

    return (
        <AuthenticatedWrapper>
            <Tabs
                screenOptions={{
                    // Screens render their own title (Screen / ModeScreenLayout)
                    headerShown: false,
                    tabBarActiveTintColor: theme.colors.primary,
                    tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
                    tabBarStyle: {
                        backgroundColor: theme.colors.surface,
                        borderTopColor: theme.colors.outlineVariant,
                        elevation: 0,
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
        </AuthenticatedWrapper>
    );
}