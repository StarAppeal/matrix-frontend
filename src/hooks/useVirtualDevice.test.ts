import { act, renderHook } from '@testing-library/react-native';
import { useIsFocused } from 'expo-router';
import { restService } from '@/src/services/RestService';
import { useVirtualDevice } from './useVirtualDevice';

jest.mock('expo-router', () => ({ useIsFocused: jest.fn() }));
jest.mock('@/src/services/RestService', () => ({ restService: { getDevices: jest.fn() } }));

const getDevices = restService.getDevices as jest.Mock;
const focused = useIsFocused as jest.Mock;

const virtual = { id: 'v', kind: 'virtual' };
const physical = { id: 'p', kind: 'esp32' };

beforeEach(() => {
    jest.useFakeTimers();
    getDevices.mockReset();
    focused.mockReturnValue(true);
    jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe('useVirtualDevice', () => {
    it('finds the virtual device', async () => {
        let resolve!: (v: unknown) => void;
        getDevices.mockReturnValue(new Promise((r) => (resolve = r)));
        const { result } = await renderHook(() => useVirtualDevice());
        expect(result.current).toBeUndefined();
        await act(async () => resolve({ ok: true, data: [physical, virtual] }));
        expect(result.current).toBe(virtual);
    });

    it('returns null without a virtual device', async () => {
        getDevices.mockResolvedValue({ ok: true, data: [physical] });
        const { result } = await renderHook(() => useVirtualDevice());
        await act(async () => {});
        expect(result.current).toBeNull();
    });

    it('does not load while unfocused', async () => {
        focused.mockReturnValue(false);
        await renderHook(() => useVirtualDevice());
        await act(async () => {});
        expect(getDevices).not.toHaveBeenCalled();
    });

    it('retries after 5 s when loading fails', async () => {
        getDevices
            .mockRejectedValueOnce(new Error('network'))
            .mockResolvedValueOnce({ ok: true, data: [virtual] });
        const { result } = await renderHook(() => useVirtualDevice());
        await act(async () => {});
        expect(result.current).toBeUndefined();

        await act(async () => {
            await jest.advanceTimersByTimeAsync(5000);
        });
        expect(getDevices).toHaveBeenCalledTimes(2);
        expect(result.current).toBe(virtual);
    });

    it('does not update or retry after unmount', async () => {
        getDevices.mockRejectedValue(new Error('network'));
        const { unmount } = await renderHook(() => useVirtualDevice());
        await act(async () => {});
        await unmount();
        await act(async () => {
            await jest.advanceTimersByTimeAsync(20000);
        });
        expect(getDevices).toHaveBeenCalledTimes(1);
    });

    it('ignores a response that arrives after unmount', async () => {
        let resolve!: (v: unknown) => void;
        getDevices.mockReturnValue(new Promise((r) => (resolve = r)));
        const { result, unmount } = await renderHook(() => useVirtualDevice());
        await unmount();
        await act(async () => resolve({ ok: true, data: [virtual] }));
        expect(result.current).toBeUndefined();
    });
});
