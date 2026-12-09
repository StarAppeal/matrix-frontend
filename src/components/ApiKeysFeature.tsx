import React, { useEffect, useRef, useState } from "react";
import { Platform, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import Banner from "@/src/components/Banner";
import ConfirmDialog from "@/src/components/ConfirmDialog";
import IconButton from "@/src/components/IconButton";
import ThemedButton from "@/src/components/themed/ThemedButton";
import ThemedTextInput from "@/src/components/themed/ThemedTextInput";
import { ApiKey, restService } from "@/src/services/RestService";
import { apiErrorMessage } from '@/src/i18n/apiError';
import { apiBaseUrl } from "@/src/utils/apiBaseUrl";
import { useIsFocused } from "expo-router";
import { usePageVisible } from "@/src/hooks/useSidecarFrames";

const MAX_API_KEYS = 10;

export default function ApiKeysFeature() {
    const { t, i18n } = useTranslation();

    const [keys, setKeys] = useState<ApiKey[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [creating, setCreating] = useState(false);
    const [newToken, setNewToken] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [keyToDelete, setKeyToDelete] = useState<ApiKey | null>(null);

    const creatingRef = useRef(false);
    const [loadAttempt, setLoadAttempt] = useState(0);
    // Reloads on coming back to the screen or the browser tab, so "last used" follows calls made meanwhile
    const isFocused = useIsFocused();
    const isVisible = usePageVisible();
    const isActive = isFocused && isVisible;

    useEffect(() => {
        if (!isActive) return;
        let cancelled = false;
        restService
            .getApiKeys()
            .then((res) => {
                if (cancelled) return;
                if (res.ok) setKeys(res.data);
                else setError(t("settings.apiKeys.loadError"));
            })
            .catch(() => !cancelled && setError(t("common.connectionError")));
        return () => {
            cancelled = true;
        };
    }, [t, loadAttempt, isActive]);

    const retryLoad = () => {
        setError(null);
        setLoadAttempt((attempt) => attempt + 1);
    };

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });

    const createKey = async () => {
        // A ref, because state updates lag behind a quick second Enter
        if (!name.trim() || creatingRef.current) return;
        creatingRef.current = true;
        setCreating(true);
        setError(null);
        try {
            const res = await restService.createApiKey(name.trim());
            if (res.ok) {
                setKeys((current) => [res.data.key, ...(current ?? [])]);
                setNewToken(res.data.token);
                setCopied(false);
                setName("");
            } else {
                setError(apiErrorMessage(res.data, t("common.saveError")));
            }
        } catch {
            setError(t("common.connectionError"));
        } finally {
            creatingRef.current = false;
            setCreating(false);
        }
    };

    const deleteKey = async () => {
        const key = keyToDelete;
        setKeyToDelete(null);
        if (!key) return;
        try {
            const res = await restService.deleteApiKey(key.id);
            if (res.ok) setKeys((current) => current?.filter((k) => k.id !== key.id) ?? null);
            else setError(apiErrorMessage(res.data, t("common.saveError")));
        } catch {
            setError(t("common.connectionError"));
        }
    };

    const copyToken = async () => {
        if (!newToken || typeof navigator === "undefined" || !navigator.clipboard) return;
        try {
            await navigator.clipboard.writeText(newToken);
            setCopied(true);
        } catch {
            // Clipboard can be blocked; the token stays selectable
        }
    };

    const limitReached = (keys?.length ?? 0) >= MAX_API_KEYS;
    const canCopy = Platform.OS === "web" && typeof navigator !== "undefined" && !!navigator.clipboard;

    return (
        <View className="gap-4">
            {error ? <Banner message={error} /> : null}

            {newToken ? (
                <View className="gap-2">
                    <Banner variant="success" message={t("settings.apiKeys.created")} />
                    <View className="flex-row items-center gap-2">
                        <Text
                            selectable
                            className="flex-1 font-mono text-xs p-3 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark text-onSurface dark:text-onSurface-dark"
                        >
                            {newToken}
                        </Text>
                        {canCopy ? (
                            <IconButton
                                icon={copied ? "check" : "copy"}
                                label={t("settings.apiKeys.copy")}
                                onPress={copyToken}
                                tone={copied ? "accent" : "default"}
                            />
                        ) : null}
                    </View>
                    <Text className="text-xs text-muted dark:text-muted-dark">{t("settings.apiKeys.example")}</Text>
                    <Text
                        selectable
                        className="font-mono text-xs p-3 rounded-lg bg-surfaceVariant dark:bg-surfaceVariant-dark text-onSurface dark:text-onSurface-dark"
                    >
                        {`curl -X POST ${apiBaseUrl()}/v1/display/image \\\n  -H "Authorization: Bearer ${newToken}" \\\n  -H "Content-Type: image/png" \\\n  --data-binary @image.png`}
                    </Text>
                    <ThemedButton mode="text" className="my-0 self-start" title={t("common.close")} onPress={() => setNewToken(null)} />
                </View>
            ) : null}

            {keys === null && !error ? (
                <Text className="text-sm text-muted dark:text-muted-dark">{t("common.loading")}</Text>
            ) : null}
            {keys === null && error ? (
                <ThemedButton mode="text" className="my-0 self-start" title={t("common.retry")} onPress={retryLoad} />
            ) : null}
            {keys?.length === 0 ? (
                <Text className="text-sm text-muted dark:text-muted-dark">{t("settings.apiKeys.empty")}</Text>
            ) : null}
            {keys?.map((key) => (
                <View key={key.id} className="flex-row items-center gap-3">
                    <View className="flex-1">
                        <Text className="text-sm font-medium text-onSurface dark:text-onSurface-dark" numberOfLines={1}>
                            {key.name}
                        </Text>
                        <Text className="text-xs text-muted dark:text-muted-dark">
                            <Text className="font-mono">{key.prefix}…</Text>
                            {" · "}
                            {key.lastUsedAt
                                ? t("settings.apiKeys.lastUsed", { date: formatDate(key.lastUsedAt) })
                                : t("settings.apiKeys.neverUsed")}
                        </Text>
                    </View>
                    <IconButton icon="trash-2" label={t("common.delete")} tone="error" onPress={() => setKeyToDelete(key)} />
                </View>
            ))}

            {limitReached ? (
                <Text className="text-sm text-muted dark:text-muted-dark">
                    {t("settings.apiKeys.limitReached", { max: MAX_API_KEYS })}
                </Text>
            ) : (
                <View className="flex-row items-center gap-2">
                    <View className="flex-1">
                        <ThemedTextInput
                            label={t("settings.apiKeys.namePlaceholder")}
                            value={name}
                            onChangeText={setName}
                            onSubmitEditing={createKey}
                            returnKeyType="done"
                            maxLength={64}
                            className="my-0"
                        />
                    </View>
                    <ThemedButton
                        mode="contained"
                        className="my-0"
                        title={creating ? t("settings.apiKeys.creating") : t("settings.apiKeys.create")}
                        onPress={createKey}
                        disabled={creating || !name.trim() || keys === null}
                    />
                </View>
            )}

            <ConfirmDialog
                isVisible={keyToDelete !== null}
                title={t("settings.apiKeys.deleteTitle")}
                description={t("settings.apiKeys.deleteDescription", { name: keyToDelete?.name ?? "" })}
                confirmLabel={t("common.yesDelete")}
                destructive
                onConfirm={deleteKey}
                onCancel={() => setKeyToDelete(null)}
            />
        </View>
    );
}
