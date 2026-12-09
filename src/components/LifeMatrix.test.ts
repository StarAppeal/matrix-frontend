import { nextGeneration } from "@/src/components/LifeMatrix";

const GRID = 32;
const grid = (cells: [number, number][]) => {
    const g = new Uint8Array(GRID * GRID);
    cells.forEach(([x, y]) => (g[y * GRID + x] = 1));
    return g;
};

describe("nextGeneration", () => {
    it("turns a horizontal blinker vertical", () => {
        expect(nextGeneration(grid([[4, 5], [5, 5], [6, 5]]))).toEqual(grid([[5, 4], [5, 5], [5, 6]]));
    });

    it("keeps a block as it is", () => {
        const block = grid([[1, 1], [2, 1], [1, 2], [2, 2]]);
        expect(nextGeneration(block)).toEqual(block);
    });

    it("wraps around the edges", () => {
        expect(nextGeneration(grid([[31, 0], [0, 0], [1, 0]]))).toEqual(grid([[0, 31], [0, 0], [0, 1]]));
    });
});
