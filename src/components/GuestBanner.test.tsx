import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import GuestBanner from '@/src/components/GuestBanner';
import '@/src/i18n';

const mockReplace = jest.fn();
let mockAuth: { authenticatedUser: unknown; logout: jest.Mock };

jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock('@/src/stores/authStore', () => ({ useAuth: (selector: (s: unknown) => unknown) => selector(mockAuth) }));

const HOUR_MS = 60 * 60 * 1000;
const guest = (expiresInMs: number) => ({
    name: 'Guest-AB12',
    config: { isVisible: false, isAdmin: false, isGuest: true },
    guestExpiresAt: new Date(Date.now() + expiresInMs).toISOString(),
});

beforeEach(() => {
    mockReplace.mockReset();
    mockAuth = { authenticatedUser: guest(23 * HOUR_MS - 60_000), logout: jest.fn().mockResolvedValue(undefined) };
});

describe('GuestBanner', () => {
    it('renders nothing for regular users', async () => {
        mockAuth.authenticatedUser = { name: 'alice', config: { isVisible: false, isAdmin: false } };
        await render(<GuestBanner />);
        expect(screen.queryByText(/Demo access/)).toBeNull();
    });

    it('shows the remaining hours, rounded up', async () => {
        await render(<GuestBanner />);
        expect(screen.getByText('Demo access · expires in 23 hours')).toBeTruthy();
    });

    it('uses the singular for the last hour', async () => {
        mockAuth.authenticatedUser = guest(10 * 60_000);
        await render(<GuestBanner />);
        expect(screen.getByText('Demo access · expires in 1 hour')).toBeTruthy();
    });

    it('ends the guest session and returns to the login', async () => {
        await render(<GuestBanner />);
        await fireEvent.press(screen.getByText('End'));
        expect(mockAuth.logout).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith('/login');
    });
});
