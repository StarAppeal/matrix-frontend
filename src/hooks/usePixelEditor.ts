import { useCallback, useRef, useState } from "react";
import { blankFrame, drawLine, floodFill, getPixel, Point, Rgb, sameColor, setPixel } from "@/src/utils/pixelArt";

export type PixelTool = "pen" | "eraser" | "fill";

const HISTORY_LIMIT = 50;
const BLACK: Rgb = [0, 0, 0];

/**
 * Drawing state for PixelCanvas. The frame is mutated in place: `version` bumps on every change,
 * `commits` once per finished edit (stroke, fill, clear, undo, redo), not on every pointer move.
 */
export function usePixelEditor() {
    const frameRef = useRef<Uint8Array>(blankFrame());
    const undoRef = useRef<Uint8Array[]>([]);
    const redoRef = useRef<Uint8Array[]>([]);
    const lastPointRef = useRef<Point | null>(null);

    const [version, setVersion] = useState(0);
    const [commits, setCommits] = useState(0);
    const [history, setHistory] = useState({ canUndo: false, canRedo: false });
    const [tool, setTool] = useState<PixelTool>("pen");
    const [color, setColor] = useState<Rgb>([255, 255, 255]);

    const changed = useCallback(() => {
        setVersion((v) => v + 1);
        setHistory({ canUndo: undoRef.current.length > 0, canRedo: redoRef.current.length > 0 });
    }, []);

    const commit = () => {
        changed();
        setCommits((c) => c + 1);
    };

    const snapshot = () => {
        undoRef.current.push(frameRef.current.slice());
        if (undoRef.current.length > HISTORY_LIMIT) undoRef.current.shift();
        redoRef.current = [];
    };

    const paintColor = tool === "eraser" ? BLACK : color;

    const strokeStart = (point: Point) => {
        if (tool === "fill" && sameColor(getPixel(frameRef.current, point.x, point.y), color)) return;
        snapshot();
        if (tool === "fill") {
            floodFill(frameRef.current, point, color);
            lastPointRef.current = null;
            commit();
            return;
        }
        setPixel(frameRef.current, point.x, point.y, paintColor);
        lastPointRef.current = point;
        changed();
    };

    const strokeMove = (point: Point) => {
        const last = lastPointRef.current;
        if (!last || (last.x === point.x && last.y === point.y)) return;
        drawLine(frameRef.current, last, point, paintColor);
        lastPointRef.current = point;
        changed();
    };

    const strokeEnd = () => {
        if (!lastPointRef.current) return;
        lastPointRef.current = null;
        commit();
    };

    const clear = () => {
        snapshot();
        frameRef.current.fill(0);
        commit();
    };

    const step = (from: Uint8Array[], to: Uint8Array[]) => {
        const frame = from.pop();
        if (!frame) return;
        to.push(frameRef.current);
        frameRef.current = frame;
        commit();
    };

    const undo = () => step(undoRef.current, redoRef.current);
    const redo = () => step(redoRef.current, undoRef.current);

    const getFrame = useCallback(() => frameRef.current, []);

    // Replaces the frame without an undo step, e.g. after loading it from the backend
    const load = useCallback(
        (frame: Uint8Array) => {
            frameRef.current = frame;
            undoRef.current = [];
            redoRef.current = [];
            changed();
        },
        [changed]
    );

    return {
        getFrame,
        version,
        commits,
        tool,
        setTool,
        color,
        setColor,
        canUndo: history.canUndo,
        canRedo: history.canRedo,
        strokeStart,
        strokeMove,
        strokeEnd,
        clear,
        undo,
        redo,
        load,
    };
}
