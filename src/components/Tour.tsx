import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import Card from "@/src/components/Card";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { storage } from "@/src/utils/secureStorage";
import { GUEST_TOUR_DONE_KEY } from "@/src/utils/guestSession";

type Route = "/modes/tamagotchi" | "/modes" | "/modes/text" | "/settings";
// i18n: tour.<key>.title/description/action
type Step = { key: string; route?: Route };

const GUEST_STEPS: Step[] = [
    { key: "pet", route: "/modes/tamagotchi" },
    { key: "modes", route: "/modes" },
    { key: "text", route: "/modes/text" },
    { key: "guestApi" },
];

// Accounts manage their API keys in the settings instead of getting a demo key on the home screen
const ACCOUNT_STEPS: Step[] = [
    { key: "pet", route: "/modes/tamagotchi" },
    { key: "modes", route: "/modes" },
    { key: "text", route: "/modes/text" },
    { key: "accountApi", route: "/settings" },
];

// Kept after logout on purpose: it holds nothing personal, and the tour should not come back on every login.
// No ":" in the key: SecureStore rejects it on native.
const accountTourDoneKey = (uuid: string) => `tourDone.${uuid}`;

// The key holds "step:<n>" while the tour runs; any other value means done ("1" before steps were stored)
const STEP_PREFIX = "step:";
function storedStep(value: string | null, stepCount: number): number {
    if (!value) return 0;
    if (!value.startsWith(STEP_PREFIX)) return -1;
    const step = parseInt(value.slice(STEP_PREFIX.length), 10);
    return step >= 0 && step < stepCount ? step : 0;
}

interface Props {
    variant: "guest" | "account";
    uuid?: string;
}

export default function Tour({ variant, uuid }: Props) {
    const { t } = useTranslation();
    const router = useRouter();
    // null until the stored flag is read, so a finished tour doesn't flash up
    const [step, setStep] = useState<number | null>(null);

    const steps = variant === "guest" ? GUEST_STEPS : ACCOUNT_STEPS;
    const doneKey = variant === "guest" ? GUEST_TOUR_DONE_KEY : uuid ? accountTourDoneKey(uuid) : null;

    useEffect(() => {
        if (!doneKey) return;
        let cancelled = false;
        storage
            .getItem(doneKey)
            .then((value) => !cancelled && setStep(storedStep(value, steps.length)))
            .catch(() => !cancelled && setStep(0));
        return () => {
            cancelled = true;
        };
    }, [doneKey, steps.length]);

    if (!doneKey || step === null || step < 0) return null;

    const finish = () => {
        setStep(-1);
        storage.setItem(doneKey, "1").catch(() => {});
    };
    const current = steps[step];
    const isLast = step === steps.length - 1;
    // Stored, because the home screen can mount again after a step's link was followed
    const next = () => {
        if (isLast) return finish();
        setStep(step + 1);
        storage.setItem(doneKey, `${STEP_PREFIX}${step + 1}`).catch(() => {});
    };

    return (
        <Card
            title={t(`tour.${current.key}.title`)}
            description={t(`tour.${current.key}.description`)}
            action={
                <Text className="text-xs font-mono text-muted dark:text-muted-dark">
                    {t("tour.progress", { step: step + 1, total: steps.length })}
                </Text>
            }
        >
            <View className="flex-row flex-wrap gap-2">
                {current.route ? (
                    <ThemedButton
                        mode="contained"
                        compact
                        className="my-0"
                        title={t(`tour.${current.key}.action`)}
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
                    title={isLast ? t("tour.done") : t("tour.next")}
                    onPress={next}
                />
                {!isLast ? (
                    <ThemedButton mode="text" compact className="my-0" title={t("tour.skip")} onPress={finish} />
                ) : null}
            </View>
        </Card>
    );
}
