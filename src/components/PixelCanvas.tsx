import React, { useEffect, useRef } from "react";
import { MATRIX_SIZE, Point } from "@/src/utils/pixelArt";

interface Props {
    getFrame: () => Uint8Array;
    // Bumped by the owner on every change, since the frame is mutated in place
    version: number;
    onStrokeStart: (point: Point) => void;
    onStrokeMove: (point: Point) => void;
    onStrokeEnd: () => void;
    disabled?: boolean;
}

const GRID_LINE = "rgba(255, 255, 255, 0.07)";

// Web only: a 64x64 <canvas> scaled up with crisp pixels
export default function PixelCanvas({ getFrame, version, onStrokeStart, onStrokeMove, onStrokeEnd, disabled }: Props) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const drawingRef = useRef(false);

    useEffect(() => {
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;

        const frame = getFrame();
        const image = ctx.createImageData(MATRIX_SIZE, MATRIX_SIZE);
        for (let src = 0, dst = 0; src < frame.length; src += 3, dst += 4) {
            image.data[dst] = frame[src];
            image.data[dst + 1] = frame[src + 1];
            image.data[dst + 2] = frame[src + 2];
            image.data[dst + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
    }, [getFrame, version]);

    const toPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clamp = (v: number) => Math.min(MATRIX_SIZE - 1, Math.max(0, Math.floor(v)));
        return {
            x: clamp(((e.clientX - rect.left) / rect.width) * MATRIX_SIZE),
            y: clamp(((e.clientY - rect.top) / rect.height) * MATRIX_SIZE),
        };
    };

    const endStroke = () => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        onStrokeEnd();
    };

    return (
        <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1" }}>
            <canvas
                ref={canvasRef}
                width={MATRIX_SIZE}
                height={MATRIX_SIZE}
                style={{
                    width: "100%",
                    height: "100%",
                    display: "block",
                    imageRendering: "pixelated",
                    touchAction: "none",
                    cursor: disabled ? "default" : "crosshair",
                    opacity: disabled ? 0.5 : 1,
                    borderRadius: 8,
                    background: "#000",
                }}
                onPointerDown={(e) => {
                    if (disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drawingRef.current = true;
                    onStrokeStart(toPoint(e));
                }}
                onPointerMove={(e) => {
                    if (drawingRef.current) onStrokeMove(toPoint(e));
                }}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
            />
            <div
                aria-hidden
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    borderRadius: 8,
                    backgroundImage: `linear-gradient(to right, ${GRID_LINE} 1px, transparent 1px), linear-gradient(to bottom, ${GRID_LINE} 1px, transparent 1px)`,
                    backgroundSize: `calc(100% / ${MATRIX_SIZE}) calc(100% / ${MATRIX_SIZE})`,
                }}
            />
        </div>
    );
}
