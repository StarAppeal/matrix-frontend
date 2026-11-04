import React, { useEffect, useRef, useState } from "react";
import { Image, Platform, View } from "react-native";
import { FrameSource, MatrixFrame } from "@/src/hooks/useSidecarFrames";
import { displayBrightnessFactor } from "@/src/utils/ledBrightness";

const SIZE = 64;
const LED_RADIUS = 0.36;
// Unlit LEDs stay faintly visible, like on the real panel
const OFF_LEVEL = 22;

interface Props {
    source: FrameSource;
    /** Percent, like `global.brightness`. */
    brightness?: number;
}

function createCanvas(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function createLedMask(cell: number) {
    const mask = createCanvas(cell, cell);
    const ctx = mask.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cell / 2, cell / 2, cell * LED_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    return mask;
}

/**
 * Draws the frame as round LEDs with glow: the 64x64 frame is scaled up twice, once blurred for
 * the glow and once sharp, masked to circles. Three drawImage calls per frame instead of 4096 arcs.
 */
function WebLedMatrix({ source, brightness = 100 }: Props) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [pixelSize, setPixelSize] = useState(0);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const observer = new ResizeObserver(([entry]) => {
            const cssSize = Math.min(entry.contentRect.width, entry.contentRect.height);
            const cell = Math.max(1, Math.floor((cssSize * window.devicePixelRatio) / SIZE));
            setPixelSize(cell * SIZE);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || pixelSize === 0) return;
        const ctx = canvas.getContext("2d")!;
        const cell = pixelSize / SIZE;

        const glowSrc = createCanvas(SIZE, SIZE);
        const dotSrc = createCanvas(SIZE, SIZE);
        const dots = createCanvas(pixelSize, pixelSize);
        const glowCtx = glowSrc.getContext("2d")!;
        const dotSrcCtx = dotSrc.getContext("2d")!;
        const dotsCtx = dots.getContext("2d")!;
        const glowData = glowCtx.createImageData(SIZE, SIZE);
        const dotData = dotSrcCtx.createImageData(SIZE, SIZE);
        const maskPattern = dotsCtx.createPattern(createLedMask(cell), "repeat")!;
        const factor = displayBrightnessFactor(brightness);

        let rafId: number | null = null;

        const draw = () => {
            rafId = null;
            const frame = source.latest;
            const rgb = frame instanceof Uint8Array && frame.length >= SIZE * SIZE * 3 ? frame : null;

            for (let i = 0; i < SIZE * SIZE; i++) {
                const r = rgb ? rgb[i * 3] * factor : 0;
                const g = rgb ? rgb[i * 3 + 1] * factor : 0;
                const b = rgb ? rgb[i * 3 + 2] * factor : 0;
                const o = i * 4;
                glowData.data[o] = r;
                glowData.data[o + 1] = g;
                glowData.data[o + 2] = b;
                glowData.data[o + 3] = 255;
                dotData.data[o] = Math.max(r, OFF_LEVEL);
                dotData.data[o + 1] = Math.max(g, OFF_LEVEL);
                dotData.data[o + 2] = Math.max(b, OFF_LEVEL);
                dotData.data[o + 3] = 255;
            }
            glowCtx.putImageData(glowData, 0, 0);
            dotSrcCtx.putImageData(dotData, 0, 0);

            dotsCtx.globalCompositeOperation = "source-over";
            dotsCtx.imageSmoothingEnabled = false;
            dotsCtx.drawImage(dotSrc, 0, 0, pixelSize, pixelSize);
            dotsCtx.globalCompositeOperation = "destination-in";
            dotsCtx.fillStyle = maskPattern;
            dotsCtx.fillRect(0, 0, pixelSize, pixelSize);

            ctx.globalCompositeOperation = "source-over";
            ctx.filter = "none";
            ctx.fillStyle = "#050505";
            ctx.fillRect(0, 0, pixelSize, pixelSize);
            ctx.globalCompositeOperation = "lighter";
            ctx.filter = `blur(${cell * 0.9}px)`;
            ctx.globalAlpha = 0.7;
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(glowSrc, 0, 0, pixelSize, pixelSize);
            ctx.filter = "none";
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(dots, 0, 0);
        };

        const schedule = () => {
            if (rafId === null) rafId = requestAnimationFrame(draw);
        };

        schedule();
        const unsubscribe = source.subscribe(schedule);
        return () => {
            unsubscribe();
            if (rafId !== null) cancelAnimationFrame(rafId);
        };
    }, [source, pixelSize, brightness]);

    return (
        <div
            ref={containerRef}
            style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
            <canvas
                ref={canvasRef}
                width={pixelSize}
                height={pixelSize}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
        </div>
    );
}

function NativeLedMatrix({ source, brightness = 100 }: Props) {
    const [frame, setFrame] = useState<MatrixFrame | null>(source.latest);

    useEffect(() => source.subscribe(setFrame), [source]);

    return typeof frame === "string" ? (
        <Image
            source={{ uri: frame }}
            className="w-full h-full"
            resizeMode="contain"
            // The view behind is black, so opacity dims like the panel does
            style={{ opacity: displayBrightnessFactor(brightness) }}
            fadeDuration={0}
            accessibilityIgnoresInvertColors
        />
    ) : <View className="w-full h-full" />;
}

export default function LedMatrixCanvas({ source, brightness }: Props) {
    return Platform.OS === "web"
        ? <WebLedMatrix source={source} brightness={brightness} />
        : <NativeLedMatrix source={source} brightness={brightness} />;
}
