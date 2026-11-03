import { act, renderHook } from '@testing-library/react-native';
import { usePixelEditor } from './usePixelEditor';
import { blankFrame, getPixel } from '@/src/utils/pixelArt';

const setup = async () => await renderHook(() => usePixelEditor());

const stroke = async (r: Awaited<ReturnType<typeof setup>>, from: { x: number; y: number }, to: { x: number; y: number }) => {
    await act(() => r.result.current.strokeStart(from));
    await act(() => r.result.current.strokeMove(to));
    await act(() => r.result.current.strokeEnd());
};

describe('usePixelEditor', () => {
    it('commits once per stroke while intermediate moves only bump version', async () => {
        const r = await setup();
        await act(() => r.result.current.strokeStart({ x: 0, y: 0 }));
        const v1 = r.result.current.version;
        await act(() => r.result.current.strokeMove({ x: 5, y: 0 }));
        await act(() => r.result.current.strokeMove({ x: 9, y: 0 }));
        expect(r.result.current.version).toBeGreaterThan(v1);
        expect(r.result.current.commits).toBe(0);

        await act(() => r.result.current.strokeEnd());
        expect(r.result.current.commits).toBe(1);
        expect(getPixel(r.result.current.getFrame(), 9, 0)).toEqual([255, 255, 255]);
    });

    it('strokeEnd without a stroke does not commit', async () => {
        const r = await setup();
        await act(() => r.result.current.strokeEnd());
        expect(r.result.current.commits).toBe(0);
    });

    it('undoes and redoes a stroke', async () => {
        const r = await setup();
        await stroke(r, { x: 1, y: 1 }, { x: 4, y: 1 });
        expect(r.result.current.canUndo).toBe(true);

        await act(() => r.result.current.undo());
        expect(getPixel(r.result.current.getFrame(), 2, 1)).toEqual([0, 0, 0]);
        expect(r.result.current.canRedo).toBe(true);

        await act(() => r.result.current.redo());
        expect(getPixel(r.result.current.getFrame(), 2, 1)).toEqual([255, 255, 255]);
    });

    it('clears the redo list after drawing again', async () => {
        const r = await setup();
        await stroke(r, { x: 1, y: 1 }, { x: 4, y: 1 });
        await act(() => r.result.current.undo());
        expect(r.result.current.canRedo).toBe(true);

        await stroke(r, { x: 10, y: 10 }, { x: 12, y: 10 });
        expect(r.result.current.canRedo).toBe(false);
    });

    it('undo and redo on empty history do nothing', async () => {
        const r = await setup();
        await act(() => r.result.current.undo());
        await act(() => r.result.current.redo());
        expect(r.result.current.commits).toBe(0);
    });

    it('limits the history to 50 steps', async () => {
        const r = await setup();
        for (let i = 0; i < 60; i++) await stroke(r, { x: i, y: 0 }, { x: i, y: 1 });

        let undos = 0;
        while (r.result.current.canUndo) {
            await act(() => r.result.current.undo());
            undos++;
        }
        expect(undos).toBe(50);
    });

    it('fill with the current colour creates no undo step', async () => {
        const r = await setup();
        await act(() => r.result.current.setTool('fill'));
        await act(() => r.result.current.setColor([0, 0, 0]));
        await act(() => r.result.current.strokeStart({ x: 3, y: 3 }));
        expect(r.result.current.canUndo).toBe(false);
        expect(r.result.current.commits).toBe(0);
    });

    it('fill with another colour commits immediately', async () => {
        const r = await setup();
        await act(() => r.result.current.setTool('fill'));
        await act(() => r.result.current.setColor([1, 2, 3]));
        await act(() => r.result.current.strokeStart({ x: 3, y: 3 }));
        expect(r.result.current.commits).toBe(1);
        expect(getPixel(r.result.current.getFrame(), 63, 63)).toEqual([1, 2, 3]);
        expect(r.result.current.canUndo).toBe(true);
    });

    it('eraser paints black', async () => {
        const r = await setup();
        await stroke(r, { x: 2, y: 2 }, { x: 4, y: 2 });
        await act(() => r.result.current.setTool('eraser'));
        await stroke(r, { x: 2, y: 2 }, { x: 4, y: 2 });
        expect(getPixel(r.result.current.getFrame(), 3, 2)).toEqual([0, 0, 0]);
    });

    it('clear blanks the frame and can be undone', async () => {
        const r = await setup();
        await stroke(r, { x: 2, y: 2 }, { x: 4, y: 2 });
        await act(() => r.result.current.clear());
        expect(r.result.current.getFrame()).toEqual(blankFrame());
        await act(() => r.result.current.undo());
        expect(getPixel(r.result.current.getFrame(), 3, 2)).toEqual([255, 255, 255]);
    });

    it('load replaces the frame and resets the history without a commit', async () => {
        const r = await setup();
        await stroke(r, { x: 2, y: 2 }, { x: 4, y: 2 });
        const commits = r.result.current.commits;
        const loaded = blankFrame();
        loaded[0] = 9;

        await act(() => r.result.current.load(loaded));
        expect(r.result.current.getFrame()).toBe(loaded);
        expect(r.result.current.canUndo).toBe(false);
        expect(r.result.current.canRedo).toBe(false);
        expect(r.result.current.commits).toBe(commits);
    });
});
