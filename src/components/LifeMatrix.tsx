import React, { useEffect, useState } from "react";
import { useIsFocused } from "expo-router";
import MatrixFrame from "@/src/components/MatrixFrame";
import { FrameSource } from "@/src/hooks/useSidecarFrames";
import { usePageVisible } from "@/src/hooks/usePageVisible";
import { usePrefersReducedMotion } from "@/src/hooks/useDemoFrames";

const SIZE = 64;
// Cell size and color of the Game of Life mode's defaults
const CELL = 2;
const GRID = SIZE / CELL;
const COLOR = [0, 255, 255];
const STEP_MS = 150;
// Gliders and long oscillators never settle, so start over now and then anyway
const MAX_GENERATIONS = 400;

function randomGrid(): Uint8Array {
    const grid = new Uint8Array(GRID * GRID);
    for (let i = 0; i < grid.length; i++) grid[i] = Math.random() < 0.3 ? 1 : 0;
    return grid;
}

export function nextGeneration(grid: Uint8Array): Uint8Array {
    const next = new Uint8Array(GRID * GRID);
    for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
            let neighbours = 0;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx || dy) neighbours += grid[((y + dy + GRID) % GRID) * GRID + ((x + dx + GRID) % GRID)];
                }
            }
            const alive = grid[y * GRID + x] === 1;
            next[y * GRID + x] = neighbours === 3 || (alive && neighbours === 2) ? 1 : 0;
        }
    }
    return next;
}

function render(grid: Uint8Array): Uint8Array {
    const frame = new Uint8Array(SIZE * SIZE * 3);
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            if (grid[Math.floor(y / CELL) * GRID + Math.floor(x / CELL)]) frame.set(COLOR, (y * SIZE + x) * 3);
        }
    }
    return frame;
}

const sameGrid = (a: Uint8Array, b: Uint8Array) => a.every((cell, i) => cell === b[i]);

/**
 * Game of Life computed in the browser, for places that show what a matrix does without having one.
 * Unlike the recorded demo it shows no clock, which would look wrong inside the app.
 */
export default function LifeMatrix({ className, accessibilityLabel }: { className?: string; accessibilityLabel: string }) {
    const [source] = useState(() => new FrameSource());
    const isFocused = useIsFocused();
    const visible = usePageVisible();
    const reducedMotion = usePrefersReducedMotion();

    useEffect(() => {
        let grid = randomGrid();
        let previous = grid;
        let generation = 0;
        source.push(render(grid));
        if (!isFocused || !visible || reducedMotion) return;

        const timer = setInterval(() => {
            const next = nextGeneration(grid);
            generation++;
            // Still or blinking in place: nothing happens any more
            const settled = sameGrid(next, grid) || sameGrid(next, previous);
            if (settled || generation >= MAX_GENERATIONS) {
                previous = grid = randomGrid();
                generation = 0;
            } else {
                previous = grid;
                grid = next;
            }
            source.push(render(grid));
        }, STEP_MS);
        return () => clearInterval(timer);
    }, [source, isFocused, visible, reducedMotion]);

    return (
        <MatrixFrame
            source={source}
            status="live"
            hasFrame
            accessibilityLabel={accessibilityLabel}
            className={className}
        />
    );
}
