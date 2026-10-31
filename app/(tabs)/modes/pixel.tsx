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
import { PixelTool, usePixelEditor } from "@/src/hooks/usePixelEditor";
import { useTimeout } from "@/src/hooks/useTimeout";
import { useMatrixStore } from "@/src/stores";
import { useAuth } from "@/src/stores/authStore";
import { restService } from "@/src/services/RestService";
import { storage } from "@/src/utils/secureStorage";
import { decodeFrame, encodeFrame, FRAME_BYTES, Rgb } from "@/src/utils/pixelArt";

const LIVE_DEBOUNCE_MS = 300;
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

const sameColor = (a: Rgb, b: Rgb) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

export default function PixelScreen() {
    const { t } = useTranslation();
    const uuid = useAuth((s) => s.authenticatedUser?.uuid);
    const setGlobalMode = useMatrixStore((s) => s.setGlobalMode);
    const isWeb = Platform.OS === "web";

    const [loaded, setLoaded] = useState(false);
    const [live, setLive] = useState(false);
    const [liveError, setLiveError] = useState<string | null>(null);
    const [recentColors, setRecentColors] = useState<Rgb[]>(DEFAULT_COLORS);
    const scheduleLiveSend = useTimeout();
    const liveSendingRef = useRef(false);
    const livePendingRef = useRef(false);

    const editor = usePixelEditor();
    const { load } = editor;

    // Per user, so a shared browser doesn't show someone else's drawing
    const draftKey = `pixelDraft:${uuid}`;

    const sendFrame = async (frame: Uint8Array) => {
        const response = await restService.updatePixelFrame(frame);
        if (response.ok) {
            // The backend switched the matrix to pixel mode
            setGlobalMode("pixel");
            await storage.removeItem(draftKey);
        }
        return response;
    };

    // One request at a time; edits made meanwhile go out as one follow-up with the newest frame
    const sendLive = async () => {
        if (liveSendingRef.current) {
            livePendingRef.current = true;
            return;
        }
        liveSendingRef.current = true;
        try {
            do {
                livePendingRef.current = false;
                const response = await sendFrame(editor.getFrame());
                setLiveError(response.ok ? null : t("common.saveError"));
            } while (livePendingRef.current);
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
            const draft = await storage.getItem(`pixelDraft:${uuid}`).catch(() => null);
            const frame = (draft ? decodeFrame(draft) : null) ?? (await restService.getPixelFrame());
            if (cancelled) return;
            if (frame?.length === FRAME_BYTES) load(frame);
            setLoaded(true);
        })();

        return () => {
            cancelled = true;
        };
    }, [uuid, isWeb, load]);

    const pickColor = (color: Rgb) => {
        editor.setColor(color);
        if (editor.tool === "eraser") editor.setTool("pen");
        setRecentColors((colors) => [color, ...colors.filter((c) => !sameColor(c, color))].slice(0, MAX_RECENT_COLORS));
    };

    const toggleLive = (value: boolean) => {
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
            disableSave={!loaded}
            onSave={() => sendFrame(editor.getFrame())}
        >
            <PixelCanvas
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
                            { value: "pen", label: t("modes.pixelScreen.pen"), icon: "pencil" },
                            { value: "eraser", label: t("modes.pixelScreen.eraser"), icon: "eraser" },
                            { value: "fill", label: t("modes.pixelScreen.fill"), icon: "format-color-fill" },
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
                disabled={!loaded}
            />
            {liveError ? <Banner message={liveError} /> : null}
        </ModeScreenLayout>
    );
}
