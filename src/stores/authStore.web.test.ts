import type { User } from '@/src/model/User';
import { restService } from '@/src/services/RestService';
import { useAuthStore } from './authStore';
import { useMatrixStore } from './matrixStore';

jest.mock('@/src/services/RestService', () => ({
    restService: { getSelf: jest.fn(), login: jest.fn(), logout: jest.fn() },
    setTokenProvider: jest.fn(),
    setUnauthorizedHandler: jest.fn(),
}));


// Runs in the jest-expo/web project: auth is cookie based, there is no token
const getSelf = restService.getSelf as jest.Mock;
const logoutApi = restService.logout as jest.Mock;
const user = { id: 'u1', username: 'alice' } as unknown as User;

beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ isAuthenticated: null, token: null, authenticatedUser: null, loading: true });
});

it('checks the session without a token', async () => {
    getSelf.mockResolvedValue({ ok: true, data: user });

    await useAuthStore.getState().checkAuthStatus();

    expect(getSelf).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, authenticatedUser: user });
});

it('does not keep a token after login', async () => {
    (restService.login as jest.Mock).mockResolvedValue({ ok: true, data: {} });
    getSelf.mockResolvedValue({ ok: true, data: user });

    await useAuthStore.getState().login('alice', 'pw');

    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, token: null });
});

it('logs out locally even if the logout request fails', async () => {
    useAuthStore.setState({ isAuthenticated: true, authenticatedUser: user });
    useMatrixStore.getState().setGlobalMode('clock');
    logoutApi.mockRejectedValue(new Error('Network Error'));

    await useAuthStore.getState().logout();

    expect(logoutApi).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, authenticatedUser: null });
    expect(useMatrixStore.getState().matrixState.global.mode).toBe('idle');
});
