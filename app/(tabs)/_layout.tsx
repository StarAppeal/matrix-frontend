import {Tabs} from 'expo-router';
import React from "react";
import {Feather} from "@expo/vector-icons";
import {useTheme} from "@/src/stores";
import AuthenticatedWrapper from "@/src/components/AuthenticatedWrapper";
import LanguageSwitcher from "@/src/components/LanguageSwitcher";
import { useTranslation } from "react-i18next";

// Mode screens stay navigable but get no tab bar entry (`href: null` would mark them hidden and redirect to the first tab).
const hiddenTab = {tabBarItemStyle: {display: 'none' as const}};

export default function TabLayout() {
    const theme = useTheme();
    const {t} = useTranslation();

    return (
        <AuthenticatedWrapper>
            <Tabs
                screenOptions={{
                    headerStyle: {backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant},
                    headerTitleStyle: {color: theme.colors.onSurface},
                    headerTitleContainerStyle: {paddingHorizontal: 16},
                    tabBarActiveTintColor: theme.colors.primary,
                    //sceneContainerStyle: { backgroundColor: theme.colors.background },
                    tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
                    tabBarStyle: {
                        backgroundColor: theme.colors.surface,
                        borderTopColor: theme.colors.outlineVariant,
                        elevation: 0,
                    },
                    headerRight: () => <LanguageSwitcher />,
                }}
            >
                <Tabs.Screen
                    name="index"
                    options={{
                        title: t('tabs.home', 'Home'),
                        tabBarIcon: ({color}) => <Feather size={28} name="home" color={color as string}/>,
                    }}
                />

                <Tabs.Screen
                    name="modes/index"
                    options={{
                        title: t('tabs.modes', 'Modes'),
                        tabBarIcon: ({color}) => <Feather size={28} name="grid" color={color as string}/>,
                    }}
                />

                <Tabs.Screen
                    name="devices"
                    options={{
                        title: t('tabs.devices', 'Devices'),
                        tabBarIcon: ({color}) => <Feather size={28} name="monitor" color={color as string}/>,
                    }}
                />

                <Tabs.Screen
                    name="settings"
                    options={{
                        title: t('tabs.settings', 'Settings'),
                        tabBarIcon: ({color}) => <Feather size={28} name="settings" color={color as string}/>,
                    }}
                />

                <Tabs.Screen name="modes/text" options={{...hiddenTab, title: t('modes.text', 'Text')}}/>
                <Tabs.Screen name="modes/image" options={{...hiddenTab, title: t('modes.image', 'Images')}}/>
                <Tabs.Screen name="modes/music" options={{...hiddenTab, title: t('modes.music', 'Music')}}/>
                <Tabs.Screen name="modes/clock" options={{...hiddenTab, title: t('modes.clock', 'Clock')}}/>
                <Tabs.Screen name="modes/game_of_life" options={{...hiddenTab, title: t('modes.game_of_life', 'Game of Life')}}/>
                <Tabs.Screen name="modes/tamagotchi" options={{...hiddenTab, title: t('modes.tamagotchi', 'Tamagotchi')}}/>

            </Tabs>
        </AuthenticatedWrapper>
    );
}