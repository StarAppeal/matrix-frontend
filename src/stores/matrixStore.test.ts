import type { MatrixState } from '@/src/model/User';
import { useMatrixStore } from './matrixStore';

const state = () => useMatrixStore.getState();

beforeEach(() => {
    state().resetToDefaults();
});

describe('initializeFromUser', () => {
    it('merges a partial state over the defaults per section', () => {
        const defaults = state().matrixState;
        state().initializeFromUser({
            global: { mode: 'clock' },
            text: { text: 'Hi' },
        } as unknown as MatrixState);

        const { matrixState } = state();
        expect(matrixState.global).toEqual({ mode: 'clock', brightness: defaults.global.brightness });
        expect(matrixState.text).toEqual({ ...defaults.text, text: 'Hi' });
        expect(matrixState.clock).toEqual(defaults.clock);
    });

    it.each([null, undefined])('falls back to defaults for %s', (value) => {
        state().setGlobalMode('text');
        state().initializeFromUser(value);
        expect(state().matrixState.global.mode).toBe('idle');
    });

    it('keeps unknown modes as given', () => {
        state().initializeFromUser({ global: { mode: 'pixel', brightness: 10 } } as unknown as MatrixState);
        expect(state().matrixState.global).toEqual({ mode: 'pixel', brightness: 10 });
    });
});

describe('resetToDefaults', () => {
    it('restores the defaults after changes', () => {
        state().setGlobalMode('music');
        state().updateModeConfig('clock', { color: [1, 2, 3] });
        state().resetToDefaults();

        expect(state().matrixState.global.mode).toBe('idle');
        expect(state().matrixState.clock.color).toEqual([0, 255, 0]);
    });
});

describe('updateModeConfig', () => {
    it('changes only the given fields of the given mode', () => {
        const before = state().matrixState;
        state().updateModeConfig('text', { speed: 9 });

        const after = state().matrixState;
        expect(after.text).toEqual({ ...before.text, speed: 9 });
        expect(after.clock).toBe(before.clock);
        expect(after.global).toBe(before.global);
    });
});

describe('setGlobalMode', () => {
    it('keeps brightness untouched', () => {
        state().setGlobalMode('game_of_life');
        expect(state().matrixState.global).toEqual({ mode: 'game_of_life', brightness: 100 });
    });
});
