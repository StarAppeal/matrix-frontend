import {create} from 'zustand';
import {MatrixState} from '@/src/model/User';

const defaultMatrixState: MatrixState = {
    global: {mode: 'idle', brightness: 100},
    text: { text: 'Hello World', align: 'center', speed: 5, size: 3, color: [255, 255, 255] },
    image: {
        s3_key: "",
        fit: "contain",
    },
    clock: {color: [0, 255, 0]},
    music: {fullscreen: false},
    game_of_life: {color: [0, 255, 255], speed: 10, cell_size: 2}
};

// Every MatrixState section except `global` holds the config of one mode
export type ModeConfigKey = Exclude<keyof MatrixState, 'global'>;

const MODE_CONFIG_KEYS = Object.keys(defaultMatrixState).filter((k) => k !== 'global') as ModeConfigKey[];

function fromLastState(lastState?: MatrixState | null): MatrixState {
    return {
        ...defaultMatrixState,
        ...(lastState || {}),
        global: {...defaultMatrixState.global, ...(lastState?.global || {})},
        text: {...defaultMatrixState.text, ...(lastState?.text || {})},
        image: {...defaultMatrixState.image, ...(lastState?.image || {})},
        clock: {...defaultMatrixState.clock, ...(lastState?.clock || {})},
        music: {...defaultMatrixState.music, ...(lastState?.music || {})},
        game_of_life: { ...defaultMatrixState.game_of_life, ...(lastState?.game_of_life || {}) },
    };
}

// Keeps the old reference for unchanged content, so screens watching a section don't see a change
function keepIfEqual<T>(current: T, next: T): T {
    return JSON.stringify(current) === JSON.stringify(next) ? current : next;
}

interface MatrixStore {
    // State
    matrixState: MatrixState;
    // Last state known to be on the server; a section whose reference differs from matrixState is an unsaved draft
    serverState: MatrixState;

    // Actions
    setGlobalMode: (mode: MatrixState['global']['mode']) => void;
    updateModeConfig: <K extends ModeConfigKey>(mode: K, config: Partial<MatrixState[K]>) => void;
    initializeFromUser: (lastState?: MatrixState | null) => void;
    // Like initializeFromUser, but keeps unsaved drafts of mode sections
    syncFromServer: (lastState?: MatrixState | null) => void;
    markSaved: () => void;
    resetToDefaults: () => void;
}

export const useMatrixStore = create<MatrixStore>()((set) => ({
    matrixState: defaultMatrixState,
    serverState: defaultMatrixState,

    setGlobalMode: (mode) =>
        set((state) => ({
            matrixState: {
                ...state.matrixState,
                global: {...state.matrixState.global, mode},
            },
        })),

    updateModeConfig: (mode, config) =>
        set((state) => ({
            matrixState: {
                ...state.matrixState,
                [mode]: {...state.matrixState[mode], ...config},
            },
        })),

    initializeFromUser: (lastState) => {
        const next = fromLastState(lastState);
        set(() => ({matrixState: next, serverState: next}));
    },

    syncFromServer: (lastState) =>
        set((state) => {
            const next = fromLastState(lastState);
            const matrixState = {...next, global: keepIfEqual(state.matrixState.global, next.global)};
            const serverState = {...next, global: matrixState.global};
            for (const key of MODE_CONFIG_KEYS) {
                const local = state.matrixState[key];
                if (local !== state.serverState[key]) {
                    (matrixState as Record<ModeConfigKey, unknown>)[key] = local;
                } else {
                    const value = keepIfEqual(local, next[key]);
                    (matrixState as Record<ModeConfigKey, unknown>)[key] = value;
                    (serverState as Record<ModeConfigKey, unknown>)[key] = value;
                }
            }
            return {matrixState, serverState};
        }),

    markSaved: () => set((state) => ({serverState: state.matrixState})),

    resetToDefaults: () =>
        set(() => ({
            matrixState: defaultMatrixState,
            serverState: defaultMatrixState,
        })),
}));
