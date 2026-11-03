import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ChangePasswordForm from './ChangePasswordForm';
import { restService } from '@/src/services/RestService';
import '@/src/i18n';

jest.mock('@/src/services/RestService', () => ({ restService: { changeSelfPassword: jest.fn() } }));
jest.mock('@/src/stores/authStore', () => ({ useAuthStore: { setState: jest.fn() } }));

const changePassword = restService.changeSelfPassword as jest.Mock;
const onSuccess = jest.fn();
const onCancel = jest.fn();

const fill = async (current: string, next: string, confirm: string) => {
    // Paper does not expose the label to queries; the inputs come in DOM order
    const [a, b, c] = screen.getAllByTestId('text-input-outlined');
    await fireEvent.changeText(a, current);
    await fireEvent.changeText(b, next);
    await fireEvent.changeText(c, confirm);
};

beforeEach(() => {
    jest.useFakeTimers();
    changePassword.mockReset();
    onSuccess.mockReset();
    onCancel.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe('ChangePasswordForm', () => {
    it('rejects empty fields without calling the service', async () => {
        await render(<ChangePasswordForm onSuccess={onSuccess} onCancel={onCancel} />);
        await fill('old', 'new', '');
        await fireEvent.press(screen.getByText('Confirm'));
        expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
        expect(changePassword).not.toHaveBeenCalled();
    });

    it('rejects mismatching passwords without calling the service', async () => {
        await render(<ChangePasswordForm onSuccess={onSuccess} onCancel={onCancel} />);
        await fill('old', 'new1', 'new2');
        await fireEvent.press(screen.getByText('Confirm'));
        expect(screen.getByText("The passwords don't match.")).toBeTruthy();
        expect(changePassword).not.toHaveBeenCalled();
    });

    it('submits and reports success after a short delay', async () => {
        changePassword.mockResolvedValue({ ok: true, data: { message: 'Password changed' } });
        await render(<ChangePasswordForm onSuccess={onSuccess} onCancel={onCancel} />);
        await fill('old', 'new', 'new');
        await fireEvent.press(screen.getByText('Confirm'));

        expect(changePassword).toHaveBeenCalledWith('old', 'new', 'new');
        expect(screen.getByText('Password changed')).toBeTruthy();
        expect(onSuccess).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(1500);
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it('shows a connection error when the request throws', async () => {
        changePassword.mockRejectedValue(new Error('network'));
        await render(<ChangePasswordForm onSuccess={onSuccess} onCancel={onCancel} />);
        await fill('old', 'new', 'new');
        await fireEvent.press(screen.getByText('Confirm'));
        expect(screen.getByText('Connection error')).toBeTruthy();
        expect(onSuccess).not.toHaveBeenCalled();
    });

    it('cancels', async () => {
        await render(<ChangePasswordForm onSuccess={onSuccess} onCancel={onCancel} />);
        await fireEvent.press(screen.getByText('Cancel'));
        expect(onCancel).toHaveBeenCalled();
    });
});
