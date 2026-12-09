import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AddDeviceForm from './AddDeviceForm';
import { restService } from '@/src/services/RestService';
import '@/src/i18n';

jest.mock('@/src/services/RestService', () => ({ restService: { pairDevice: jest.fn() } }));

const pairDevice = restService.pairDevice as jest.Mock;
const onPaired = jest.fn();
const onCancel = jest.fn();

const enter = async (code: string, name?: string) => {
    // Paper does not expose the label to queries; the inputs come in DOM order
    const [codeInput, nameInput] = screen.getAllByTestId('text-input-outlined');
    await fireEvent.changeText(codeInput, code);
    if (name !== undefined) await fireEvent.changeText(nameInput, name);
};

const submit = () => fireEvent.press(screen.getByText('Connect'));

beforeEach(() => {
    pairDevice.mockReset();
    onPaired.mockReset();
    onCancel.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('AddDeviceForm', () => {
    it('does not submit an incomplete code', async () => {
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter('K7F-2');
        await submit();
        expect(pairDevice).not.toHaveBeenCalled();
    });

    it('says how many characters of the code are missing', async () => {
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        expect(screen.getByText('6 more characters')).toBeTruthy();
        await enter('K7F-2Q');
        expect(screen.getByText('1 more character')).toBeTruthy();
        await enter('K7F-2QX');
        expect(screen.queryByText(/more character/)).toBeNull();
    });

    it.each(['K7F-2QX', 'k7f 2qx', 'K7F2QX'])('accepts the complete code %s', async (code) => {
        pairDevice.mockResolvedValue({ ok: true, data: { id: 'd1' } });
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter(code);
        await submit();
        // The backend normalizes the code itself, so the raw input is sent
        expect(pairDevice).toHaveBeenCalledWith(code, undefined);
        expect(onPaired).toHaveBeenCalledWith({ id: 'd1' });
    });

    it('sends the trimmed name', async () => {
        pairDevice.mockResolvedValue({ ok: true, data: { id: 'd1' } });
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter('K7F2QX', '  Kitchen ');
        await submit();
        expect(pairDevice).toHaveBeenCalledWith('K7F2QX', 'Kitchen');
    });

    it.each([
        [404, 'The code is invalid or expired.'],
        [409, 'You have already connected the maximum number of devices.'],
        [429, 'Too many attempts.'],
        [500, 'The matrix could not be connected.'],
    ])('maps status %s to a message', async (status, text) => {
        pairDevice.mockResolvedValue({ ok: false, data: { status } });
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter('K7F2QX');
        await submit();
        expect(screen.getByText(new RegExp(text))).toBeTruthy();
        expect(onPaired).not.toHaveBeenCalled();
    });

    it('shows a connection error when the request throws', async () => {
        pairDevice.mockRejectedValue(new Error('network'));
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter('K7F2QX');
        await submit();
        expect(screen.getByText('Connection error')).toBeTruthy();
    });

    it('clears the error when the code changes', async () => {
        pairDevice.mockResolvedValue({ ok: false, data: { status: 404 } });
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await enter('K7F2QX');
        await submit();
        await enter('K7F2QY');
        expect(screen.queryByText(/invalid or expired/)).toBeNull();
    });

    it('cancels', async () => {
        await render(<AddDeviceForm onPaired={onPaired} onCancel={onCancel} />);
        await fireEvent.press(screen.getByText('Cancel'));
        expect(onCancel).toHaveBeenCalled();
    });
});
