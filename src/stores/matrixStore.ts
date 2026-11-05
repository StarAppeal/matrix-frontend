import {create} from 'zustand';
import {MatrixState} from '@/src/model/User';

const defaultMatrixState: MatrixState = {
    global: {mode: 'idle', brightness: 50},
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
    // Bumped by every save and every applied server state, so a refresh can tell it is outdated
    generation: number;
    savesInFlight: number;

    // Actions
    setGlobalMode: (mode: MatrixState['global']['mode']) => void;
    setGlobalBrightness: (brightness: number) => void;
    updateModeConfig: <K extends ModeConfigKey>(mode: K, config: Partial<MatrixState[K]>) => void;
    initializeFromUser: (lastState?: MatrixState | null) => void;
    // Like initializeFromUser, but keeps unsaved drafts of mode sections. `global` is not a draft:
    // it is only set right before or after a save, and a save in flight blocks syncing.
    syncFromServer: (lastState?: MatrixState | null) => void;
    // Returns the state to send
    beginSave: () => MatrixState;
    // Like beginSave, but sends only the local `global`, so unsaved mode drafts stay drafts
    beginGlobalSave: () => MatrixState;
    // saved: the state now on the server, or undefined if the save failed or did not send the matrix state
    endSave: (saved?: MatrixState) => void;
    resetToDefaults: () => void;
}

export const useMatrixStore = create<MatrixStore>()((set, get) => ({
    matrixState: defaultMatrixState,
    serverState: defaultMatrixState,
    generation: 0,
    savesInFlight: 0,

    setGlobalMode: (mode) =>
        set((state) => ({
            matrixState: {
                ...state.matrixState,
                global: {...state.matrixState.global, mode},
            },
        })),

    setGlobalBrightness: (brightness) =>
        set((state) => ({
            matrixState: {
                ...state.matrixState,
                global: {...state.matrixState.global, brightness},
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
        set((state) => ({matrixState: next, serverState: next, generation: state.generation + 1}));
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
            return {matrixState, serverState, generation: state.generation + 1};
        }),

    beginSave: () => {
        set((state) => ({generation: state.generation + 1, savesInFlight: state.savesInFlight + 1}));
        return get().matrixState;
    },

    beginGlobalSave: () => {
        set((state) => ({generation: state.generation + 1, savesInFlight: state.savesInFlight + 1}));
        const {serverState, matrixState} = get();
        return {...serverState, global: matrixState.global};
    },

    // Sections edited during the request differ from `saved` and so stay drafts
    endSave: (saved) =>
        set((state) => ({
            savesInFlight: Math.max(0, state.savesInFlight - 1),
            generation: state.generation + 1,
            ...(saved ? {serverState: saved} : {}),
        })),

    resetToDefaults: () =>
        set(() => ({
            matrixState: defaultMatrixState,
            serverState: defaultMatrixState,
            savesInFlight: 0,
        })),
}));
