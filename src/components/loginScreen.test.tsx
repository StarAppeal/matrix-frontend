import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LoginScreen from '@/app/login';
import '@/src/i18n';

const mockReplace = jest.fn();
let mockAuth: {
    isAuthenticated: boolean | null;
    login: jest.Mock;
    loginAsGuest: jest.Mock;
    error: { field: string; message: string } | null;
};

jest.mock('expo-router', () => ({
    useRouter: () => ({ replace: mockReplace }),
    Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/src/stores/authStore', () => ({ useAuth: (selector: (s: unknown) => unknown) => selector(mockAuth) }));
jest.mock('@/src/components/PixelWordmark', () => () => null);
jest.mock('@/src/components/themed/ThemedBackground', () => ({ children }: { children: React.ReactNode }) => children);
let mockOperatorPlaceholders = false;
jest.mock('@/src/legal/operator', () => ({
    ...jest.requireActual('@/src/legal/operator'),
    hasOperatorPlaceholders: () => mockOperatorPlaceholders,
}));

const typeCredentials = async (user: string, pass: string) => {
    // Paper does not expose the label to queries; the inputs come in DOM order
    const [username, password] = screen.getAllByTestId('text-input-outlined');
    await fireEvent.changeText(username, user);
    await fireEvent.changeText(password, pass);
};

beforeEach(() => {
    mockReplace.mockReset();
    mockAuth = {
        isAuthenticated: false,
        login: jest.fn().mockResolvedValue(undefined),
        loginAsGuest: jest.fn().mockResolvedValue(undefined),
        error: null,
    };
    delete process.env.EXPO_PUBLIC_GUEST_ACCESS;
    mockOperatorPlaceholders = false;
});

describe('LoginScreen', () => {
    it('hides the guest button unless guest access is enabled', async () => {
        await render(<LoginScreen />);
        expect(screen.queryByText('Try it live')).toBeNull();
    });

    it('hides the guest button while the imprint still has placeholders', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        mockOperatorPlaceholders = true;
        await render(<LoginScreen />);
        expect(screen.queryByText('Try it live')).toBeNull();
    });

    it('starts a guest session from the guest button', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        await render(<LoginScreen />);
        await fireEvent.press(screen.getByText('Try it live'));
        expect(mockAuth.loginAsGuest).toHaveBeenCalledTimes(1);
        expect(mockAuth.login).not.toHaveBeenCalled();
    });

    it('asks for both fields instead of calling login', async () => {
        await render(<LoginScreen />);
        await typeCredentials('alice', '');
        await fireEvent.press(screen.getByText('Sign in'));
        expect(screen.getByText('Please enter username and password.')).toBeTruthy();
        expect(mockAuth.login).not.toHaveBeenCalled();
    });

    it('logs in with the entered credentials', async () => {
        await render(<LoginScreen />);
        await typeCredentials('alice', 'secret');
        await fireEvent.press(screen.getByText('Sign in'));
        expect(mockAuth.login).toHaveBeenCalledWith('alice', 'secret', false);
    });

    it('shows a username error at the username field only', async () => {
        mockAuth.error = { field: 'username', message: 'Unknown user' };
        await render(<LoginScreen />);
        expect(screen.getAllByText('Unknown user')).toHaveLength(1);
    });

    it('shows a password error at the password field only', async () => {
        mockAuth.error = { field: 'password', message: 'Wrong password' };
        await render(<LoginScreen />);
        expect(screen.getAllByText('Wrong password')).toHaveLength(1);
    });

    it('shows a general error as banner', async () => {
        mockAuth.error = { field: 'general', message: 'Server down' };
        await render(<LoginScreen />);
        expect(screen.getByText('Server down')).toBeTruthy();
    });

    it('runs a single login while pending and allows a retry afterwards', async () => {
        let finish!: () => void;
        mockAuth.login.mockReturnValue(new Promise<void>((r) => (finish = r)));
        await render(<LoginScreen />);
        await typeCredentials('alice', 'secret');
        // act() waits for the pending login, so the first press is only settled after finish()
        const first = fireEvent.press(screen.getByText('Sign in'));
        await new Promise((r) => setTimeout(r, 0));
        expect(mockAuth.login).toHaveBeenCalledTimes(1);

        finish();
        await first;
        await fireEvent.press(screen.getByText('Sign in'));
        expect(mockAuth.login).toHaveBeenCalledTimes(2);
    });

    it('links the legal pages, and the privacy policy from the guest notice', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        await render(<LoginScreen />);
        expect(screen.getByText('Legal notice')).toBeTruthy();
        expect(screen.getByText('Privacy')).toBeTruthy();
        expect(screen.getByText('More in the privacy policy')).toBeTruthy();
    });

    it('redirects once authenticated', async () => {
        mockAuth.isAuthenticated = true;
        await render(<LoginScreen />);
        expect(mockReplace).toHaveBeenCalledWith('/');
    });
});
