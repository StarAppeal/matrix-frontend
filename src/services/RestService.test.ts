import MockAdapter from 'axios-mock-adapter';

import * as mod from './RestService';

const mock = new MockAdapter((mod.restService as any).api);
const loadService = () => ({ mod, mock });

let errorSpy: jest.SpyInstance;
beforeEach(() => {
    mock.reset();
    mod.setUnauthorizedHandler(() => {});
    mod.setTokenProvider(() => null);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    errorSpy.mockRestore();
});
describe('request handling', () => {
    it('returns a 2xx body unchanged', async () => {
        const { mod, mock } = loadService();
        const body = { ok: true, data: { id: '1' } };
        mock.onGet('/user/me').reply(200, body);

        await expect(mod.restService.getSelf()).resolves.toEqual(body);
    });

    it('maps a 4xx API error and attaches the status', async () => {
        const { mod, mock } = loadService();
        mock.onGet('/user/me').reply(400, {
            ok: false,
            data: { message: 'bad', code: 'E_BAD', details: { field: 'x' } },
        });

        await expect(mod.restService.getSelf()).resolves.toEqual({
            ok: false,
            data: { message: 'bad', code: 'E_BAD', details: { field: 'x' }, status: 400 },
        });
    });

    it('maps an HTML body (e.g. nginx 413) to an empty message with the status', async () => {
        const { mod, mock } = loadService();
        mock.onGet('/user/me').reply(413, '<html>Request Entity Too Large</html>');

        await expect(mod.restService.getSelf()).resolves.toEqual({
            ok: false,
            data: { message: '', code: undefined, details: undefined, status: 413 },
        });
    });

    it('rethrows network errors', async () => {
        const { mod, mock } = loadService();
        mock.onGet('/user/me').networkError();

        await expect(mod.restService.getSelf()).rejects.toThrow('Network Error');
    });

    it('rethrows 5xx responses', async () => {
        const { mod, mock } = loadService();
        mock.onGet('/user/me').reply(503);

        await expect(mod.restService.getSelf()).rejects.toMatchObject({ response: { status: 503 } });
    });
});

describe('unauthorized handler', () => {
    it('is called on 401 for a regular endpoint', async () => {
        const { mod, mock } = loadService();
        const handler = jest.fn();
        mod.setUnauthorizedHandler(handler);
        mock.onGet('/user/me').reply(401, { ok: false, data: { message: '' } });

        await mod.restService.getSelf();
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it.each(['/auth/login', '/auth/logout'])('is not called on 401 from %s', async (url) => {
        const { mod, mock } = loadService();
        const handler = jest.fn();
        mod.setUnauthorizedHandler(handler);
        mock.onPost(url).reply(401, { ok: false, data: { message: '' } });

        if (url === '/auth/login') await mod.restService.login('u', 'p');
        else await mod.restService.logout();
        expect(handler).not.toHaveBeenCalled();
    });

    it('is not called for other error statuses', async () => {
        const { mod, mock } = loadService();
        const handler = jest.fn();
        mod.setUnauthorizedHandler(handler);
        mock.onGet('/user/me').reply(403, { ok: false, data: { message: '' } });

        await mod.restService.getSelf();
        expect(handler).not.toHaveBeenCalled();
    });
});

describe('authentication transport', () => {
    it('sends a Bearer token on native and no credentials flag', async () => {
        const { mod, mock } = loadService();
        mod.setTokenProvider(() => 'tok');
        mock.onGet('/user/me').reply(200, { ok: true, data: {} });

        await mod.restService.getSelf();
        expect(mock.history.get[0].headers?.Authorization).toBe('Bearer tok');
        expect((mod.restService as any).api.defaults.withCredentials).toBe(false);
    });

    it('sends no Authorization header on native without a token', async () => {
        const { mod, mock } = loadService();
        mod.setTokenProvider(() => null);
        mock.onGet('/user/me').reply(200, { ok: true, data: {} });

        await mod.restService.getSelf();
        expect(mock.history.get[0].headers?.Authorization).toBeUndefined();
    });
});
