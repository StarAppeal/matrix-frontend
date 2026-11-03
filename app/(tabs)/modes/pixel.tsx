import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import ModeScreenLayout from "@/src/components/ModeScreenLayout";
import PixelCanvas from "@/src/components/PixelCanvas";
import FieldLabel from "@/src/components/FieldLabel";
import Banner from "@/src/components/Banner";
import IconButton from "@/src/components/IconButton";
import SwitchRow from "@/src/components/SwitchRow";
import ColorSelector from "@/src/components/themed/ColorSelector";
import ThemedSegmentedButtons from "@/src/components/themed/ThemedSegmentedButtons";
import ThemedButton from "@/src/components/themed/ThemedButton";
import { PixelTool, usePixelEditor } from "@/src/hooks/usePixelEditor";
import { useTimeout } from "@/src/hooks/useTimeout";
import { useIsWide } from "@/src/hooks/useIsWide";
import { useMatrixStore } from "@/src/stores";
import { useAuth } from "@/src/stores/authStore";
import { restService } from "@/src/services/RestService";
import { storage } from "@/src/utils/secureStorage";
import { decodeFrame, encodeFrame, FRAME_BYTES, framesEqual, Rgb, sameColor } from "@/src/utils/pixelArt";

const LIVE_DEBOUNCE_MS = 300;
const RATE_LIMIT_RETRY_MS = 2000;
const MAX_RECENT_COLORS = 8;
const DEFAULT_COLORS: Rgb[] = [
    [255, 255, 255],
    [255, 0, 0],
    [255, 160, 0],
    [255, 255, 0],
    [0, 255, 0],
    [0, 255, 255],
    [0, 0, 255],
    [255, 0, 255],
];

type LoadState = "loading" | "ready" | "error";

export default function PixelScreen() {
    const { t } = useTranslation();
    const uuid = useAuth((s) => s.authenticatedUser?.uuid);
    const setGlobalMode = useMatrixStore((s) => s.setGlobalMode);
    const isWeb = Platform.OS === "web";

    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [draftLoaded, setDraftLoaded] = useState(false);
    const [live, setLive] = useState(false);
    const [liveError, setLiveError] = useState<string | null>(null);
    const [recentColors, setRecentColors] = useState<Rgb[]>(DEFAULT_COLORS);
    const scheduleLiveSend = useTimeout();
    // Read by already scheduled sends, so turning live off also drops them
    const liveRef = useRef(false);
    const liveSendingRef = useRef(false);
    const livePendingRef = useRef(false);

    const editor = usePixelEditor();
    const isWide = useIsWide();
    const { load } = editor;
    const ready = loadState === "ready";

    // Per user, so a shared browser doesn't show someone else's drawing
    const draftKey = `pixelDraft:${uuid}`;

    const sendFrame = async () => {
        const sent = editor.getFrame().slice();
        const response = await restService.updatePixelFrame(sent);
        if (response.ok) {
            // The backend switched the matrix to pixel mode
            setGlobalMode("pixel");
            setDraftLoaded(false);
            // Edits made while the request ran are not on the matrix yet and stay in the draft
            if (framesEqual(sent, editor.getFrame())) await storage.removeItem(draftKey);
        }
        return response;
    };

    // One request at a time; edits made meanwhile go out as one follow-up with the newest frame
    const sendLive = async () => {
        if (!liveRef.current) return;
        if (liveSendingRef.current) {
            livePendingRef.current = true;
            return;
        }
        liveSendingRef.current = true;
        try {
            do {
                livePendingRef.current = false;
                const response = await sendFrame();
                if (response.ok) {
                    setLiveError(null);
                } else {
                    setLiveError(t("common.saveError"));
                    if (response.data.status === 429) scheduleLiveSend(sendLive, RATE_LIMIT_RETRY_MS);
                }
            } while (livePendingRef.current && liveRef.current);
        } catch {
            setLiveError(t("common.connectionError"));
        } finally {
            liveSendingRef.current = false;
        }
    };

    const onCommit = useEffectEvent(() => {
        storage.setItem(draftKey, encodeFrame(editor.getFrame())).catch(() => undefined);
        if (live) scheduleLiveSend(sendLive, LIVE_DEBOUNCE_MS);
    });

    useEffect(() => {
        if (editor.commits > 0) onCommit();
    }, [editor.commits]);

    useEffect(() => {
        if (!uuid || !isWeb) return;
        let cancelled = false;

        (async () => {
            const stored = await storage.getItem(draftKey).catch(() => null);
            const draft = stored ? decodeFrame(stored) : null;
            const frame = draft ?? (await restService.getPixelFrame());
            if (cancelled) return;
            // Without the stored frame, sending would paint a black canvas over it
            if (frame?.length !== FRAME_BYTES) {
                setLoadState("error");
                return;
            }
            load(frame);
            setDraftLoaded(draft !== null);
            setLoadState("ready");
        })();

        return () => {
            cancelled = true;
        };
    }, [uuid, isWeb, draftKey, load, loadAttempt]);

    const reload = () => {
        setLoadState("loading");
        setLoadAttempt((n) => n + 1);
    };

    const discardDraft = async () => {
        await storage.removeItem(draftKey);
        setDraftLoaded(false);
        reload();
    };

    const pickColor = (color: Rgb) => {
        editor.setColor(color);
        if (editor.tool === "eraser") editor.setTool("pen");
        setRecentColors((colors) => [color, ...colors.filter((c) => !sameColor(c, color))].slice(0, MAX_RECENT_COLORS));
    };

    const toggleLive = (value: boolean) => {
        liveRef.current = value;
        setLive(value);
        setLiveError(null);
        if (value) sendLive();
    };

    if (!isWeb) {
        return (
            <ModeScreenLayout
                mode="pixel"
                title={t("modes.pixelScreen.title")}
                subtitle={t("modes.pixelScreen.subtitle")}
                hidePreview
                disableSave
            >
                <Banner variant="info" message={t("modes.pixelScreen.webOnly")} />
            </ModeScreenLayout>
        );
    }

    return (
        <ModeScreenLayout
            mode="pixel"
            title={t("modes.pixelScreen.title")}
            subtitle={t("modes.pixelScreen.subtitle")}
            hidePreview
            disableSave={!ready}
            onSave={sendFrame}
        >
            {loadState === "error" ? (
                <View className="gap-2">
                    <Banner message={t("modes.pixelScreen.loadError")} />
                    <ThemedButton mode="outlined" className="my-0 self-start" title={t("common.retry")} onPress={reload} />
                </View>
            ) : null}
            {draftLoaded ? (
                <View className="gap-2">
                    <Banner variant="info" message={t("modes.pixelScreen.draftLoaded")} />
                    <ThemedButton
                        mode="text"
                        className="my-0 self-start"
                        title={t("modes.pixelScreen.discardDraft")}
                        onPress={discardDraft}
                    />
                </View>
            ) : null}

            <PixelCanvas
                disabled={!ready}
                getFrame={editor.getFrame}
                version={editor.version}
                onStrokeStart={editor.strokeStart}
                onStrokeMove={editor.strokeMove}
                onStrokeEnd={editor.strokeEnd}
            />

            <View className="flex-row items-center gap-2">
                <View className="flex-1">
                    <ThemedSegmentedButtons<PixelTool>
                        value={editor.tool}
                        onValueChange={editor.setTool}
                        buttons={[
                            { value: "pen", label: isWide ? t("modes.pixelScreen.pen") : undefined, accessibilityLabel: t("modes.pixelScreen.pen"), icon: "pencil" },
                            { value: "eraser", label: isWide ? t("modes.pixelScreen.eraser") : undefined, accessibilityLabel: t("modes.pixelScreen.eraser"), icon: "eraser" },
                            { value: "fill", label: isWide ? t("modes.pixelScreen.fill") : undefined, accessibilityLabel: t("modes.pixelScreen.fill"), icon: "format-color-fill" },
                        ]}
                        className="my-0"
                    />
                </View>
                <IconButton
                    icon="rotate-ccw"
                    label={t("modes.pixelScreen.undo")}
                    onPress={editor.undo}
                    disabled={!editor.canUndo}
                />
                <IconButton
                    icon="rotate-cw"
                    label={t("modes.pixelScreen.redo")}
                    onPress={editor.redo}
                    disabled={!editor.canRedo}
                />
                <IconButton icon="trash-2" label={t("modes.pixelScreen.clear")} onPress={editor.clear} tone="error" />
            </View>

            <View className="gap-2">
                <FieldLabel>{t("modes.pixelScreen.color")}</FieldLabel>
                <ColorSelector defaultColor={editor.color} onSelect={pickColor} />
                <View className="flex-row flex-wrap gap-2">
                    {recentColors.map((color) => {
                        const selected = editor.tool !== "eraser" && sameColor(color, editor.color);
                        return (
                            <Pressable
                                key={color.join(",")}
                                onPress={() => pickColor(color)}
                                accessibilityRole="button"
                                accessibilityLabel={`rgb(${color.join(", ")})`}
                                accessibilityState={{ selected }}
                                className={`w-8 h-8 rounded-md border-2 ${selected ? "border-primary dark:border-primary-dark" : "border-outline dark:border-outline-dark"}`}
                                style={{ backgroundColor: `rgb(${color.join(",")})` }}
                            />
                        );
                    })}
                </View>
            </View>

            <SwitchRow
                label={t("modes.pixelScreen.live")}
                description={t("modes.pixelScreen.liveDescription")}
                value={live}
                onValueChange={toggleLive}
                disabled={!ready}
            />
            {liveError ? <Banner message={liveError} /> : null}
        </ModeScreenLayout>
    );
}
