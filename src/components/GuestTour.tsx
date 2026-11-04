import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import Card from "@/src/components/Card";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { storage } from "@/src/utils/secureStorage";
import { GUEST_TOUR_DONE_KEY } from "@/src/utils/guestSession";

type Step = { key: "pet" | "modes" | "text" | "api"; route?: "/modes/tamagotchi" | "/modes" | "/modes/text" };
const STEPS: Step[] = [
    { key: "pet", route: "/modes/tamagotchi" },
    { key: "modes", route: "/modes" },
    { key: "text", route: "/modes/text" },
    { key: "api" },
];

export default function GuestTour() {
    const { t } = useTranslation();
    const router = useRouter();
    // null until the stored flag is read, so a finished tour doesn't flash up
    const [step, setStep] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;
        storage
            .getItem(GUEST_TOUR_DONE_KEY)
            .then((done) => !cancelled && setStep(done ? -1 : 0))
            .catch(() => !cancelled && setStep(0));
        return () => {
            cancelled = true;
        };
    }, []);

    if (step === null || step < 0) return null;

    const finish = () => {
        setStep(-1);
        storage.setItem(GUEST_TOUR_DONE_KEY, "1").catch(() => {});
    };
    const current = STEPS[step];
    const isLast = step === STEPS.length - 1;
    const next = () => (isLast ? finish() : setStep(step + 1));

    return (
        <Card
            title={t(`guest.tour.${current.key}.title`)}
            description={t(`guest.tour.${current.key}.description`)}
            action={
                <Text className="text-xs font-mono text-muted dark:text-muted-dark">
                    {t("guest.tour.progress", { step: step + 1, total: STEPS.length })}
                </Text>
            }
        >
            <View className="flex-row flex-wrap gap-2">
                {current.route ? (
                    <ThemedButton
                        mode="contained"
                        compact
                        className="my-0"
                        title={t(`guest.tour.${current.key}.action`)}
                        onPress={() => {
                            next();
                            router.push(current.route!);
                        }}
                    />
                ) : null}
                <ThemedButton
                    mode="outlined"
                    compact
                    className="my-0"
                    title={isLast ? t("guest.tour.done") : t("guest.tour.next")}
                    onPress={next}
                />
                {!isLast ? (
                    <ThemedButton mode="text" compact className="my-0" title={t("guest.tour.skip")} onPress={finish} />
                ) : null}
            </View>
        </Card>
    );
}
