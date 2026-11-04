import { AxiosError } from 'axios';
import type { User } from '@/src/model/User';
import { restService, setUnauthorizedHandler } from '@/src/services/RestService';
import { useAuthStore } from './authStore';
import { useMatrixStore } from './matrixStore';

jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn().mockResolvedValue(null),
    setItemAsync: jest.fn().mockResolvedValue(undefined),
    deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/src/services/RestService', () => ({
    restService: { getSelf: jest.fn(), login: jest.fn(), logout: jest.fn(), createGuest: jest.fn() },
    setTokenProvider: jest.fn(),
    setUnauthorizedHandler: jest.fn(),
}));


// Registered once when authStore is loaded, so grab it before any mock gets cleared
const unauthorizedHandler = (setUnauthorizedHandler as jest.Mock).mock.calls[0][0] as () => void;

const getSelf = restService.getSelf as jest.Mock;
const login = restService.login as jest.Mock;
const logoutApi = restService.logout as jest.Mock;
const createGuest = restService.createGuest as jest.Mock;

const user = {
    id: 'u1',
    username: 'alice',
    lastState: { global: { mode: 'text', brightness: 42 }, text: { text: 'Hi' } },
} as unknown as User;

const initialState = {
    isAuthenticated: null,
    token: null,
    authenticatedUser: null,
    error: null,
    loading: true,
    offline: false,
    guestApiKey: null,
};
const state = () => useAuthStore.getState();

const networkError = () => new AxiosError('Network Error', 'ERR_NETWORK');
const httpError = (status: number) =>
    new AxiosError('fail', 'ERR_BAD_RESPONSE', undefined, undefined, { status } as never);

beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    useAuthStore.setState(initialState);
    useMatrixStore.getState().resetToDefaults();
});

afterEach(async () => {
    // Let a pending retry fire (it is a no-op once offline is false) so the module-level timer is released
    useAuthStore.setState({ offline: false });
    await jest.runOnlyPendingTimersAsync();
    jest.useRealTimers();
});

describe('loginAsGuest', () => {
    const SecureStore = jest.requireMock('expo-secure-store');
    const guest = { ...user, name: 'Guest-AB12', config: { isVisible: false, isAdmin: false, isGuest: true } } as unknown as User;

    it('creates a guest with the device timezone, keeps the demo key and loads the user', async () => {
        createGuest.mockResolvedValue({ ok: true, data: { token: 'gtok', expiresAt: '2026-11-05T00:00:00Z', apiKey: 'lmx_demo' } });
        getSelf.mockResolvedValue({ ok: true, data: guest });

        await state().loginAsGuest();

        expect(createGuest).toHaveBeenCalledWith(Intl.DateTimeFormat().resolvedOptions().timeZone);
        expect(state()).toMatchObject({
            isAuthenticated: true,
            authenticatedUser: guest,
            token: 'gtok',
            guestApiKey: 'lmx_demo',
            loading: false,
            error: null,
        });
        expect(SecureStore.setItemAsync).toHaveBeenCalledWith('guestApiKey', 'lmx_demo');
        expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('guestTourDone');
    });

    it('shows the localized limit error when the demo is full', async () => {
        const full = httpError(503);
        full.response!.data = { ok: false, data: { message: 'Too many', code: 'GUEST_LIMIT_REACHED' } };
        createGuest.mockRejectedValue(full);

        await state().loginAsGuest();

        expect(state().isAuthenticated).toBe(false);
        expect(state().error?.field).toBe('general');
        expect(state().error?.message).toMatch(/busy|ausgelastet/);
        expect(getSelf).not.toHaveBeenCalled();
    });

    it('shows the localized error for a refused request below 500', async () => {
        createGuest.mockResolvedValue({ ok: false, data: { message: 'Too many', code: 'TOO_MANY_REQUESTS', status: 429 } });

        await state().loginAsGuest();

        expect(state().error?.message).toMatch(/Too many requests|Zu viele/);
    });

    it('forgets the demo key on logout', async () => {
        useAuthStore.setState({ isAuthenticated: true, authenticatedUser: guest, guestApiKey: 'lmx_demo' });

        await state().logout();

        expect(state().guestApiKey).toBeNull();
        expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('guestApiKey');
    });

    it('restores the demo key when a guest session is checked again', async () => {
        useAuthStore.setState({ token: 'gtok' });
        SecureStore.getItemAsync.mockResolvedValueOnce('lmx_demo');
        getSelf.mockResolvedValue({ ok: true, data: guest });

        await state().checkAuthStatus();

        expect(state().guestApiKey).toBe('lmx_demo');
    });

    it('does not read a demo key for regular users', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockResolvedValue({ ok: true, data: user });
        SecureStore.getItemAsync.mockClear();

        await state().checkAuthStatus();

        expect(state().guestApiKey).toBeNull();
        expect(SecureStore.getItemAsync).not.toHaveBeenCalledWith('guestApiKey');
    });
});

describe('login', () => {
    it('authenticates, stores the native token and initializes the matrix store', async () => {
        login.mockResolvedValue({ ok: true, data: { token: 'tok' } });
        getSelf.mockResolvedValue({ ok: true, data: user });

        await state().login('alice', 'pw');

        expect(state()).toMatchObject({
            isAuthenticated: true,
            authenticatedUser: user,
            token: 'tok',
            loading: false,
            error: null,
        });
        expect(useMatrixStore.getState().matrixState.global).toMatchObject({ mode: 'text', brightness: 42 });
        expect(useMatrixStore.getState().matrixState.text.text).toBe('Hi');
    });

    it('takes the error field from details.field', async () => {
        login.mockResolvedValue({
            ok: false,
            data: { message: 'nope', details: { field: 'password' }, status: 401 },
        });

        await state().login('alice', 'wrong');

        expect(state()).toMatchObject({ isAuthenticated: false, loading: false });
        expect(state().error?.field).toBe('password');
        expect(getSelf).not.toHaveBeenCalled();
    });

    it('falls back to the general field without details', async () => {
        login.mockResolvedValue({ ok: false, data: { message: 'nope' } });

        await state().login('alice', 'wrong');

        expect(state().error?.field).toBe('general');
    });

    it('reports a general error when the request throws', async () => {
        login.mockRejectedValue(networkError());

        await state().login('alice', 'pw');

        expect(state()).toMatchObject({
            isAuthenticated: false,
            loading: false,
            error: { field: 'general', message: '' },
        });
    });

    it('does nothing when already authenticated', async () => {
        useAuthStore.setState({ isAuthenticated: true });

        await state().login('alice', 'pw');

        expect(login).not.toHaveBeenCalled();
    });
});

describe('checkAuthStatus', () => {
    it('skips the request on native without a token', async () => {
        await state().checkAuthStatus();

        expect(getSelf).not.toHaveBeenCalled();
        expect(state()).toMatchObject({ isAuthenticated: false, loading: false });
    });

    it('authenticates with a stored token', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockResolvedValue({ ok: true, data: user });

        await state().checkAuthStatus();

        expect(state()).toMatchObject({ isAuthenticated: true, authenticatedUser: user, offline: false });
    });

    it('logs out locally when the backend answers without a user (rejected token)', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockResolvedValue({ ok: false, data: { message: '', status: 401 } });

        await state().checkAuthStatus();

        expect(state()).toMatchObject({ isAuthenticated: false, authenticatedUser: null, offline: false });
        expect(state().token).toBe('tok');
    });

    it.each([
        ['network error', networkError],
        ['5xx response', () => httpError(503)],
    ])('goes offline on %s and recovers on the retry after 5s', async (_name, makeError) => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockRejectedValueOnce(makeError()).mockResolvedValueOnce({ ok: true, data: user });

        await state().checkAuthStatus();
        expect(state()).toMatchObject({ offline: true, isAuthenticated: false, token: 'tok' });

        await jest.advanceTimersByTimeAsync(4999);
        expect(getSelf).toHaveBeenCalledTimes(1);

        await jest.advanceTimersByTimeAsync(1);
        expect(getSelf).toHaveBeenCalledTimes(2);
        expect(state()).toMatchObject({ offline: false, isAuthenticated: true });
    });

    it('keeps retrying while the backend stays unreachable', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockRejectedValue(networkError());

        await state().checkAuthStatus();
        await jest.advanceTimersByTimeAsync(5000);
        await jest.advanceTimersByTimeAsync(5000);

        expect(getSelf).toHaveBeenCalledTimes(3);
        expect(state().offline).toBe(true);
    });

    it('does not go offline or retry on other errors', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockRejectedValue(httpError(400));

        await state().checkAuthStatus();
        await jest.advanceTimersByTimeAsync(20000);

        expect(state()).toMatchObject({ offline: false, isAuthenticated: false, loading: false });
        expect(getSelf).toHaveBeenCalledTimes(1);
    });

    it('does not schedule a second retry while one is pending', async () => {
        useAuthStore.setState({ token: 'tok' });
        getSelf.mockRejectedValue(networkError());

        await state().checkAuthStatus();
        await state().checkAuthStatus();
        expect(getSelf).toHaveBeenCalledTimes(2);

        await jest.advanceTimersByTimeAsync(5000);
        expect(getSelf).toHaveBeenCalledTimes(3);
    });
});

describe('unauthorized handler', () => {
    it('logs out when authenticated', async () => {
        useAuthStore.setState({ isAuthenticated: true, token: 'tok', authenticatedUser: user });

        unauthorizedHandler();
        await jest.advanceTimersByTimeAsync(0);

        expect(state()).toMatchObject({ isAuthenticated: false, token: null, authenticatedUser: null });
    });

    it('ignores 401s while not authenticated', () => {
        useAuthStore.setState({ isAuthenticated: false, token: 'tok' });

        unauthorizedHandler();

        expect(state().token).toBe('tok');
    });

    it('logs out only once for parallel 401s', async () => {
        useAuthStore.setState({ isAuthenticated: true, token: 'tok' });
        const resetSpy = jest.spyOn(useMatrixStore.getState(), 'resetToDefaults');

        unauthorizedHandler();
        unauthorizedHandler();
        await jest.advanceTimersByTimeAsync(0);

        expect(resetSpy).toHaveBeenCalledTimes(1);
    });
});

describe('logout', () => {
    it('clears auth state and resets the matrix store', async () => {
        useAuthStore.setState({ isAuthenticated: true, token: 'tok', authenticatedUser: user });
        useMatrixStore.getState().setGlobalMode('clock');

        await state().logout();

        expect(state()).toMatchObject({
            isAuthenticated: false,
            token: null,
            authenticatedUser: null,
            error: null,
            offline: false,
        });
        expect(useMatrixStore.getState().matrixState.global.mode).toBe('idle');
    });

    it('does not call the logout endpoint on native', async () => {
        await state().logout();

        expect(logoutApi).not.toHaveBeenCalled();
    });

    it('calls the logout endpoint on native for a guest, so its demo slot is freed', async () => {
        const guest = { ...user, config: { isVisible: false, isAdmin: false, isGuest: true } } as unknown as User;
        useAuthStore.setState({ isAuthenticated: true, token: 'gtok', authenticatedUser: guest });

        await state().logout();

        expect(logoutApi).toHaveBeenCalledTimes(1);
    });
});

describe('refreshUser', () => {
    const updatedUser = {
        ...user,
        lastState: { global: { mode: 'clock', brightness: 42 }, text: { text: 'From API' } },
    } as unknown as User;

    beforeEach(() => {
        useAuthStore.setState({ isAuthenticated: true, token: 't' });
        useMatrixStore.getState().initializeFromUser(user.lastState);
    });

    it('keeps unsaved drafts by default', async () => {
        useMatrixStore.getState().updateModeConfig('text', { text: 'Draft' });
        getSelf.mockResolvedValue({ ok: true, data: updatedUser });

        await state().refreshUser();

        const { matrixState } = useMatrixStore.getState();
        expect(matrixState.global.mode).toBe('clock');
        expect(matrixState.text.text).toBe('Draft');
        expect(state().authenticatedUser).toBe(updatedUser);
    });

    it('replaces drafts with preserveDrafts: false', async () => {
        useMatrixStore.getState().updateModeConfig('text', { text: 'Draft' });
        getSelf.mockResolvedValue({ ok: true, data: updatedUser });

        await state().refreshUser({ preserveDrafts: false });

        expect(useMatrixStore.getState().matrixState.text.text).toBe('From API');
    });

    const deferredSelf = () => {
        let resolve!: (value: unknown) => void;
        getSelf.mockReturnValue(new Promise((r) => { resolve = r; }));
        return () => resolve({ ok: true, data: updatedUser });
    };

    it('ignores a response when a save landed while it was in flight', async () => {
        const respond = deferredSelf();
        const refresh = state().refreshUser();
        const matrix = useMatrixStore.getState();
        matrix.setGlobalMode('music');
        matrix.endSave(matrix.beginSave());
        respond();
        await refresh;

        expect(useMatrixStore.getState().matrixState.global.mode).toBe('music');
    });

    it('ignores a response while a save is still running', async () => {
        const respond = deferredSelf();
        const refresh = state().refreshUser();
        const matrix = useMatrixStore.getState();
        matrix.setGlobalMode('music');
        const sent = matrix.beginSave();
        respond();
        await refresh;

        expect(useMatrixStore.getState().matrixState.global.mode).toBe('music');
        useMatrixStore.getState().endSave(sent);
        expect(useMatrixStore.getState().serverState.global.mode).toBe('music');
    });

    it('ignores the older of two overlapping refreshes', async () => {
        const respondFirst = deferredSelf();
        const first = state().refreshUser();
        getSelf.mockResolvedValue({ ok: true, data: user });
        await state().refreshUser();
        respondFirst();
        await first;

        expect(useMatrixStore.getState().matrixState.global.mode).toBe('text');
    });

    it('skips the request when the user is newer than maxAgeMs', async () => {
        getSelf.mockResolvedValue({ ok: true, data: user });
        await state().refreshUser();
        getSelf.mockClear();

        await state().refreshUser({ maxAgeMs: 5000 });
        expect(getSelf).not.toHaveBeenCalled();

        jest.advanceTimersByTime(5000);
        await state().refreshUser({ maxAgeMs: 5000 });
        expect(getSelf).toHaveBeenCalledTimes(1);
    });
});
