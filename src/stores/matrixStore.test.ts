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
        expect(state().matrixState.global).toEqual({ mode: 'game_of_life', brightness: 50 });
    });
});

describe('syncFromServer', () => {
    const server = (overrides: Partial<MatrixState>) => ({ ...state().serverState, ...overrides }) as MatrixState;

    it('takes global and unchanged sections from the server', () => {
        state().syncFromServer(server({
            global: { mode: 'text', brightness: 50 },
            text: { ...state().matrixState.text, text: 'From API' },
        }));

        expect(state().matrixState.global).toEqual({ mode: 'text', brightness: 50 });
        expect(state().matrixState.text.text).toBe('From API');
    });

    it('keeps an unsaved draft and still updates global', () => {
        state().updateModeConfig('text', { text: 'Draft' });
        state().syncFromServer(server({
            global: { mode: 'clock', brightness: 100 },
            text: { ...state().serverState.text, text: 'From API' },
        }));

        expect(state().matrixState.text.text).toBe('Draft');
        expect(state().matrixState.global.mode).toBe('clock');
        expect(state().serverState.text.text).toBe('From API');
    });

    it('keeps references of sections whose content did not change', () => {
        const before = state().matrixState;
        state().syncFromServer(JSON.parse(JSON.stringify(before)));

        expect(state().matrixState.clock).toBe(before.clock);
        expect(state().matrixState.global).toBe(before.global);
    });

    it('treats a section as saved again after a successful save', () => {
        state().updateModeConfig('text', { text: 'Saved' });
        state().endSave(state().beginSave());
        state().syncFromServer(server({ text: { ...state().matrixState.text, text: 'From API' } }));

        expect(state().matrixState.text.text).toBe('From API');
    });
});

describe('beginSave / endSave', () => {
    it('counts saves in flight and bumps the generation', () => {
        const generation = state().generation;
        const sent = state().beginSave();

        expect(sent).toBe(state().matrixState);
        expect(state().savesInFlight).toBe(1);
        state().endSave();
        expect(state().savesInFlight).toBe(0);
        expect(state().generation).toBeGreaterThan(generation);
    });

    it('keeps edits made during the request as drafts', () => {
        const sent = state().beginSave();
        state().updateModeConfig('clock', { color: [1, 2, 3] });
        state().endSave(sent);

        expect(state().serverState).toBe(sent);
        expect(state().matrixState.clock).not.toBe(state().serverState.clock);
        expect(state().matrixState.text).toBe(state().serverState.text);
    });

    it('leaves serverState alone when the save failed', () => {
        const before = state().serverState;
        state().setGlobalMode('music');
        state().beginSave();
        state().endSave();

        expect(state().serverState).toBe(before);
    });
});

describe('beginGlobalSave', () => {
    it('sends the local global with the saved mode sections', () => {
        state().updateModeConfig('text', { text: 'Draft' });
        state().setGlobalBrightness(30);
        const sent = state().beginGlobalSave();

        expect(sent.global).toBe(state().matrixState.global);
        expect(sent.text).toBe(state().serverState.text);
        expect(state().savesInFlight).toBe(1);
    });

    it('keeps unsaved mode drafts as drafts after the save', () => {
        state().updateModeConfig('text', { text: 'Draft' });
        state().setGlobalBrightness(30);
        state().endSave(state().beginGlobalSave());

        expect(state().serverState.global.brightness).toBe(30);
        expect(state().serverState.text.text).not.toBe('Draft');
        expect(state().matrixState.text).not.toBe(state().serverState.text);
    });
});

describe('setGlobalBrightness', () => {
    it('changes only the brightness', () => {
        state().setGlobalMode('clock');
        state().setGlobalBrightness(40);
        expect(state().matrixState.global).toEqual({ mode: 'clock', brightness: 40 });
    });

    it('is taken over by the next server sync like the mode', () => {
        state().setGlobalBrightness(40);
        state().syncFromServer({ global: { mode: 'idle', brightness: 70 } } as unknown as MatrixState);
        expect(state().matrixState.global.brightness).toBe(70);
    });
});
