import { act, renderHook } from '@testing-library/react-native';
import { restService } from '@/src/services/RestService';

jest.mock('@/src/services/RestService', () => ({ restService: { getSelfToken: jest.fn() } }));

process.env.EXPO_PUBLIC_PREVIEW_WS_URL = 'ws://sidecar';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { useSidecarFrames, FrameSource } = require('./useSidecarFrames') as typeof import('./useSidecarFrames');

class FakeWebSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    static instances: FakeWebSocket[] = [];
    readyState = FakeWebSocket.CONNECTING;
    binaryType = '';
    sent: string[] = [];
    onopen: (() => void) | null = null;
    onmessage: ((e: { data: unknown }) => void) | null = null;
    onclose: (() => void) | null = null;
    constructor(public url: string) {
        FakeWebSocket.instances.push(this);
    }
    send(data: string) {
        this.sent.push(data);
    }
    close = jest.fn(() => {
        this.readyState = FakeWebSocket.CLOSED;
    });
    open() {
        this.readyState = FakeWebSocket.OPEN;
        this.onopen?.();
    }
    message(data: unknown) {
        this.onmessage?.({ data: typeof data === 'string' || data instanceof ArrayBuffer ? data : JSON.stringify(data) });
    }
    drop() {
        this.readyState = FakeWebSocket.CLOSED;
        this.onclose?.();
    }
}

const getSelfToken = restService.getSelfToken as jest.Mock;
const last = () => FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
const flush = () => act(async () => {});
const advance = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
    jest.useFakeTimers();
    FakeWebSocket.instances = [];
    (global as unknown as { WebSocket: unknown }).WebSocket = FakeWebSocket;
    getSelfToken.mockReset().mockResolvedValue({ ok: true, data: { token: 'tok' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const mount = async (opts: { device?: string; enabled: boolean } = { enabled: true }) =>
    await renderHook((props: { device?: string; enabled: boolean }) => useSidecarFrames(props), { initialProps: opts });

describe('FrameSource', () => {
    it('notifies all subscribers and stops after unsubscribe', () => {
        const source = new FrameSource();
        const a = jest.fn();
        const b = jest.fn();
        const offA = source.subscribe(a);
        source.subscribe(b);

        source.push('x');
        expect(source.latest).toBe('x');
        expect(a).toHaveBeenCalledWith('x');
        expect(b).toHaveBeenCalledWith('x');

        offA();
        source.push(null);
        expect(a).toHaveBeenCalledTimes(1);
        expect(b).toHaveBeenCalledTimes(2);
    });
});

describe('useSidecarFrames', () => {
    it('sends AUTH on open (with device)', async () => {
        await mount({ enabled: true, device: 'dev1' });
        await flush();
        expect(last().url).toBe('ws://sidecar');
        await act(() => last().open());
        expect(JSON.parse(last().sent[0])).toEqual({ type: 'AUTH', token: 'tok', device: 'dev1' });
    });

    it('sends AUTH without device on the editor preview', async () => {
        await mount();
        await flush();
        await act(() => last().open());
        expect(JSON.parse(last().sent[0])).toEqual({ type: 'AUTH', token: 'tok' });
    });

    it('goes live on AUTH_SUCCESS and stores binary frames', async () => {
        const r = await mount();
        await flush();
        await act(() => last().open());
        await act(() => last().message({ type: 'AUTH_SUCCESS' }));
        expect(r.result.current.status).toBe('live');
        expect(r.result.current.isConnected).toBe(true);

        const buf = new Uint8Array([1, 2, 3]).buffer;
        await act(() => last().message(buf));
        expect(r.result.current.hasFrame).toBe(true);
        expect(r.result.current.source.latest).toEqual(new Uint8Array([1, 2, 3]));
    });

    it('stores PREVIEW_FRAME payloads', async () => {
        const r = await mount();
        await flush();
        await act(() => last().message({ type: 'PREVIEW_FRAME', payload: 'data:png' }));
        expect(r.result.current.source.latest).toBe('data:png');
    });

    it('backs off 1 s, 2 s, 4 s ... capped at 30 s', async () => {
        await mount();
        await flush();
        const delays = [1000, 2000, 4000, 8000, 16000, 30000, 30000];
        for (const delay of delays) {
            const count = FakeWebSocket.instances.length;
            await act(() => last().drop());
            await advance(delay - 1);
            expect(FakeWebSocket.instances).toHaveLength(count);
            await advance(1);
            expect(FakeWebSocket.instances).toHaveLength(count + 1);
        }
    });

    it('resets the backoff after AUTH_SUCCESS', async () => {
        await mount();
        await flush();
        await act(() => last().drop());
        await advance(1000);
        await act(() => last().drop());
        await advance(2000);
        await act(() => last().message({ type: 'AUTH_SUCCESS' }));
        const count = FakeWebSocket.instances.length;
        await act(() => last().drop());
        await advance(1000);
        expect(FakeWebSocket.instances).toHaveLength(count + 1);
    });

    it('gives up after 3 ERROR messages', async () => {
        const r = await mount();
        await flush();
        await act(() => last().message({ type: 'ERROR' }));
        expect(r.result.current.status).toBe('connecting');
        await advance(1000);
        await act(() => last().message({ type: 'ERROR' }));
        await advance(2000);
        await act(() => last().message({ type: 'ERROR' }));
        expect(r.result.current.status).toBe('unavailable');

        const count = FakeWebSocket.instances.length;
        await act(() => last().drop());
        await advance(60000);
        expect(FakeWebSocket.instances).toHaveLength(count);
    });

    it('BUSY sets busy and reconnects after 30 s', async () => {
        const r = await mount();
        await flush();
        const count = FakeWebSocket.instances.length;
        await act(() => last().message({ type: 'BUSY' }));
        expect(r.result.current.status).toBe('busy');
        await advance(29999);
        expect(FakeWebSocket.instances).toHaveLength(count);
        await advance(1);
        expect(FakeWebSocket.instances).toHaveLength(count + 1);
    });

    it('closes the socket, clears timers and the frame on unmount', async () => {
        const r = await mount();
        await flush();
        const ws = last();
        ws.open();
        await act(() => ws.message(new Uint8Array([1]).buffer));
        const source = r.result.current.source;
        await r.unmount();

        expect(ws.close).toHaveBeenCalled();
        expect(source.latest).toBeNull();
        const count = FakeWebSocket.instances.length;
        await advance(60000);
        expect(FakeWebSocket.instances).toHaveLength(count);
    });

    it('does not reconnect after unmount with a pending timer', async () => {
        const r = await mount();
        await flush();
        await act(() => last().drop());
        await r.unmount();
        const count = FakeWebSocket.instances.length;
        await advance(60000);
        expect(FakeWebSocket.instances).toHaveLength(count);
    });

    it('disconnects when enabled flips to false', async () => {
        const r = await mount();
        await flush();
        const ws = last();
        ws.open();
        await r.rerender({ enabled: false });
        expect(ws.close).toHaveBeenCalled();
    });

    it('does not connect while disabled', async () => {
        await mount({ enabled: false });
        await flush();
        expect(getSelfToken).not.toHaveBeenCalled();
    });

    it('schedules a reconnect when there is no token', async () => {
        getSelfToken.mockResolvedValueOnce({ ok: false, data: {} });
        await mount();
        await flush();
        expect(FakeWebSocket.instances).toHaveLength(0);
        await advance(1000);
        expect(getSelfToken).toHaveBeenCalledTimes(2);
        expect(FakeWebSocket.instances).toHaveLength(1);
    });

    it('send only writes to an open socket', async () => {
        const r = await mount();
        await flush();
        expect(r.result.current.send('x')).toBe(false);
        await act(() => last().open());
        expect(r.result.current.send('x')).toBe(true);
        expect(last().sent).toContain('x');
    });
});
