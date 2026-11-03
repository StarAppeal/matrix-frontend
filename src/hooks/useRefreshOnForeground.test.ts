import { renderHook } from '@testing-library/react-native';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@/src/stores/authStore';
import { FOREGROUND_REFRESH_MIN_INTERVAL_MS, useRefreshOnForeground } from './useRefreshOnForeground';

jest.mock('@/src/stores/authStore', () => {
    const refreshUser = jest.fn().mockResolvedValue(undefined);
    return { useAuthStore: { getState: () => ({ refreshUser }) } };
});

const refreshUser = useAuthStore.getState().refreshUser as jest.Mock;
let listener: ((status: AppStateStatus) => void) | undefined;
const remove = jest.fn();

beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
        listener = handler as typeof listener;
        return { remove } as never;
    });
});

afterEach(() => {
    jest.useRealTimers();
});

it('refreshes when the app becomes active, at most once per interval', async () => {
    await renderHook(() => useRefreshOnForeground());

    listener!('active');
    listener!('background');
    listener!('active');
    expect(refreshUser).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(FOREGROUND_REFRESH_MIN_INTERVAL_MS);
    listener!('active');
    expect(refreshUser).toHaveBeenCalledTimes(2);
});

it('does not refresh when going to the background', async () => {
    await renderHook(() => useRefreshOnForeground());
    listener!('background');
    listener!('inactive');
    expect(refreshUser).not.toHaveBeenCalled();
});

it('unsubscribes on unmount', async () => {
    const { unmount } = await renderHook(() => useRefreshOnForeground());
    await unmount();
    expect(remove).toHaveBeenCalled();
});
