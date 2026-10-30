import {create} from 'zustand';
import {MatrixState} from '@/src/model/User';

const defaultMatrixState: MatrixState = {
    global: {mode: 'idle', brightness: 100},
    text: { text: 'Hello World', align: 'center', speed: 5, size: 2, color: [255, 255, 255] },
    image: {
        image_url: 'https://i.imgur.com/DTDKgUb.png',
        s3_key: "",
        fit: "contain",
    },
    clock: {color: [0, 255, 0]},
    music: {fullscreen: false},
    game_of_life: {color: [0, 255, 255], speed: 10, cell_size: 2}
};

// Every MatrixState section except `global` holds the config of one mode
export type ModeConfigKey = Exclude<keyof MatrixState, 'global'>;

interface MatrixStore {
    // State
    matrixState: MatrixState;

    // Actions
    setGlobalMode: (mode: MatrixState['global']['mode']) => void;
    updateModeConfig: <K extends ModeConfigKey>(mode: K, config: Partial<MatrixState[K]>) => void;
    initializeFromUser: (lastState?: MatrixState | null) => void;
    resetToDefaults: () => void;
}

export const useMatrixStore = create<MatrixStore>()((set) => ({
    matrixState: defaultMatrixState,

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

    initializeFromUser: (lastState) =>
        set(() => ({
            matrixState: {
                ...defaultMatrixState,
                ...(lastState || {}),
                global: {...defaultMatrixState.global, ...(lastState?.global || {})},
                text: {...defaultMatrixState.text, ...(lastState?.text || {})},
                image: {...defaultMatrixState.image, ...(lastState?.image || {})},
                clock: {...defaultMatrixState.clock, ...(lastState?.clock || {})},
                music: {...defaultMatrixState.music, ...(lastState?.music || {})},
                game_of_life: { ...defaultMatrixState.game_of_life, ...(lastState?.game_of_life || {}) },
            },
        })),

    resetToDefaults: () =>
        set(() => ({
            matrixState: defaultMatrixState,
        })),
}));
