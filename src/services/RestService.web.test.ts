import MockAdapter from 'axios-mock-adapter';
import { restService, setTokenProvider } from './RestService';

// Runs in the jest-expo/web project, where Platform.OS is 'web'
const api = (restService as any).api;
let mock: MockAdapter;

beforeEach(() => {
    mock = new MockAdapter(api);
});
afterEach(() => {
    mock.restore();
});

it('relies on cookies: no Authorization header, withCredentials set', async () => {
    setTokenProvider(() => 'tok');
    mock.onGet('/user/me').reply(200, { ok: true, data: {} });

    await restService.getSelf();
    expect(mock.history.get[0].headers?.Authorization).toBeUndefined();
    expect(api.defaults.withCredentials).toBe(true);
});
