import { renderHook } from '@testing-library/react-native';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@/src/stores/authStore';
import { FOREGROUND_REFRESH_MAX_AGE_MS, useRefreshOnForeground } from './useRefreshOnForeground';

jest.mock('@/src/stores/authStore', () => {
    const refreshUser = jest.fn().mockResolvedValue(undefined);
    return { useAuthStore: { getState: () => ({ refreshUser }) } };
});

const refreshUser = useAuthStore.getState().refreshUser as jest.Mock;
let listener: ((status: AppStateStatus) => void) | undefined;
const remove = jest.fn();

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
        listener = handler as typeof listener;
        return { remove } as never;
    });
});

it('refreshes with a max age when the app becomes active', async () => {
    await renderHook(() => useRefreshOnForeground());

    listener!('active');
    expect(refreshUser).toHaveBeenCalledTimes(1);
    expect(refreshUser).toHaveBeenCalledWith({ maxAgeMs: FOREGROUND_REFRESH_MAX_AGE_MS });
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
