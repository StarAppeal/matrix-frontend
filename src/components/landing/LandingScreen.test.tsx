import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LandingScreen from '@/src/components/landing/LandingScreen';
import { openMailto } from '@/src/utils/openUrl';
import { restService } from '@/src/services/RestService';
import '@/src/i18n';

const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockAuth: { isAuthenticated: boolean; loginAsGuest: jest.Mock; error: { message: string } | null };
let mockOperatorPlaceholders = false;
let mockHasVideo = false;

jest.mock('expo-router', () => ({
    useRouter: () => ({ replace: mockReplace, push: mockPush }),
    Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-router/head', () => () => null);
jest.mock('@/src/stores/authStore', () => ({
    useAuth: (selector: (s: unknown) => unknown) => selector(mockAuth),
    useAuthStore: { getState: () => mockAuth },
}));
jest.mock('@/src/legal/operator', () => ({
    ...jest.requireActual('@/src/legal/operator'),
    hasOperatorPlaceholders: () => mockOperatorPlaceholders,
}));
jest.mock('@/src/components/landing/DemoMatrix', () => () => null);
jest.mock('@/src/components/landing/LandingVideo', () => ({
    __esModule: true,
    default: () => null,
    hasLandingVideo: () => mockHasVideo,
}));
jest.mock('@/src/components/PixelWordmark', () => () => null);
jest.mock('@/src/components/themed/ThemedBackground', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('@/src/utils/openUrl', () => ({ openMailto: jest.fn(), openExternal: jest.fn() }));
jest.mock('@/src/services/RestService', () => ({ restService: { reportUsage: jest.fn() } }));

beforeEach(() => {
    mockReplace.mockReset();
    mockPush.mockReset();
    jest.mocked(openMailto).mockReset();
    jest.mocked(restService.reportUsage).mockReset();
    mockAuth = { isAuthenticated: false, loginAsGuest: jest.fn(), error: null };
    mockOperatorPlaceholders = false;
    mockHasVideo = false;
    delete process.env.EXPO_PUBLIC_GUEST_ACCESS;
});

describe('LandingScreen', () => {
    it('presents the product, its features and the legal links', async () => {
        await render(<LandingScreen />);
        expect(screen.getByText('64 × 64 pixels you program yourself')).toBeTruthy();
        expect(screen.getByText('Set up by QR code')).toBeTruthy();
        expect(screen.getByText('Developer API')).toBeTruthy();
        expect(screen.getByText('Not for sale yet')).toBeTruthy();
        expect(screen.getByText('Legal notice')).toBeTruthy();
    });

    it('gives the virtual matrix its own section with a second try button when the video is there', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        mockHasVideo = true;
        await render(<LandingScreen />);
        expect(screen.getAllByText('Virtual matrix')).toHaveLength(1);
        expect(screen.getAllByText('Try it live')).toHaveLength(2);
    });

    it('offers sign in as main action while guest access is off', async () => {
        await render(<LandingScreen />);
        expect(screen.queryByText('Try it live')).toBeNull();
        await fireEvent.press(screen.getByText('Sign in'));
        expect(mockPush).toHaveBeenCalledWith('/login');
    });

    it('keeps the guest button hidden while the imprint has placeholders', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        mockOperatorPlaceholders = true;
        await render(<LandingScreen />);
        expect(screen.queryByText('Try it live')).toBeNull();
    });

    it('starts a guest session and opens the app', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        mockAuth.loginAsGuest.mockImplementation(async () => {
            mockAuth.isAuthenticated = true;
        });
        await render(<LandingScreen />);
        await fireEvent.press(screen.getByText('Try it live'));
        expect(mockAuth.loginAsGuest).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith('/');
    });

    it('shows the error when the demo cannot start', async () => {
        process.env.EXPO_PUBLIC_GUEST_ACCESS = 'true';
        mockAuth.loginAsGuest.mockImplementation(async () => {
            mockAuth.error = { message: 'The demo is full right now.' };
        });
        const { rerender } = await render(<LandingScreen />);
        await fireEvent.press(screen.getByText('Try it live'));
        await rerender(<LandingScreen />);
        expect(screen.getByText('The demo is full right now.')).toBeTruthy();
        expect(mockReplace).not.toHaveBeenCalled();
    });

    it('links the developer page from the header and the API feature and opens a mail for registering interest', async () => {
        await render(<LandingScreen />);
        await fireEvent.press(screen.getByText('For developers'));
        await fireEvent.press(screen.getByText('Read the API docs'));
        expect(mockPush.mock.calls).toEqual([['/developers'], ['/developers']]);

        await fireEvent.press(screen.getByText('Register interest'));
        expect(openMailto).toHaveBeenCalledWith(
            'mailto:interest@starappeal.tech?subject=Interest%20in%20the%20LED%20Matrix'
        );
    });

    it('counts the page view once and every click on register interest', async () => {
        const { rerender } = await render(<LandingScreen />);
        await rerender(<LandingScreen />);
        expect(jest.mocked(restService.reportUsage).mock.calls).toEqual([['landing_view']]);

        await fireEvent.press(screen.getByText('Register interest'));
        expect(restService.reportUsage).toHaveBeenLastCalledWith('interest_click');
    });

    it('leads signed-in users back to the app', async () => {
        mockAuth.isAuthenticated = true;
        await render(<LandingScreen />);
        await fireEvent.press(screen.getByText('Open app'));
        expect(mockPush).toHaveBeenCalledWith('/');
    });
});
