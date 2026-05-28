import {Tabs} from 'expo-router';
import React from "react";
import {Feather} from "@expo/vector-icons";
import {useThemeStore} from "@/src/stores";
import AuthenticatedWrapper from "@/src/components/AuthenticatedWrapper";
import LanguageSwitcher from "@/src/components/LanguageSwitcher";
import { useTranslation } from "react-i18next";

export default function TabLayout() {
    const {theme} = useThemeStore();
    const {t} = useTranslation();

    return (
        <AuthenticatedWrapper>
            <Tabs
                screenOptions={{
                    headerStyle: {backgroundColor: theme.colors.primaryContainer},
                    headerTitleStyle: {color: theme.colors.onPrimaryContainer},
                    headerTitleContainerStyle: {paddingHorizontal: 16},
                    tabBarActiveTintColor: theme.colors.primary,
                    //sceneContainerStyle: { backgroundColor: theme.colors.background },
                    tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
                    tabBarStyle: {
                        backgroundColor: theme.colors.surface,
                        borderTopColor: theme.colors.outline,
                        elevation: 4,
                    },
                    headerRight: () => <LanguageSwitcher />,
                }}
            >
                <Tabs.Screen
                    name="index"
                    options={{
                        title: t('tabs.home', 'Home'),
                        tabBarIcon: ({color}) => <Feather size={28} name="home" color={color}/>,
                    }}
                />

                <Tabs.Screen
                    name="modes/index"
                    options={{
                        title: t('tabs.modes', 'Modes'),
                        tabBarIcon: ({color}) => <Feather size={28} name="grid" color={color}/>,
                    }}
                />

                <Tabs.Screen
                    name="settings"
                    options={{
                        title: t('tabs.settings', 'Settings'),
                        tabBarIcon: ({color}) => <Feather size={28} name="settings" color={color}/>,
                    }}
                />

                <Tabs.Screen name="modes/text" options={{href: null, title: t('modes.text', 'Text')}}/>
                <Tabs.Screen name="modes/image" options={{href: null, title: t('modes.image', 'Images')}}/>
                <Tabs.Screen name="modes/music" options={{href: null, title: t('modes.music', 'Music')}}/>
                <Tabs.Screen name="modes/clock" options={{href: null, title: t('modes.clock', 'Clock')}}/>
                <Tabs.Screen name="modes/game_of_life" options={{href: null, title: t('modes.game_of_life', 'Game of Life')}}/>
                <Tabs.Screen name="modes/tamagotchi" options={{href: null, title: t('modes.tamagotchi', 'Tamagotchi')}}/>

            </Tabs>
        </AuthenticatedWrapper>
    );
}