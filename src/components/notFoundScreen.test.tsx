import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import NotFoundScreen from '@/app/+not-found';
import i18n from '@/src/i18n';

const mockRouter = { replace: jest.fn() };
let mockPathname = '/does-not-exist';

jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => mockPathname }));
jest.mock('@/src/components/themed/ThemedBackground', () => ({ children }: { children: React.ReactNode }) => children);

beforeEach(async () => {
    jest.clearAllMocks();
    mockPathname = '/does-not-exist';
    await i18n.changeLanguage('en');
});

describe('NotFoundScreen', () => {
    it('names the missing address', async () => {
        await render(<NotFoundScreen />);
        expect(screen.getByLabelText('Error 404')).toBeTruthy();
        expect(screen.getByText('Page not found')).toBeTruthy();
        expect(screen.getByText('/does-not-exist')).toBeTruthy();
    });

    it('leads back to the start page', async () => {
        await render(<NotFoundScreen />);
        await fireEvent.press(screen.getByText('Go to the start page'));
        expect(mockRouter.replace).toHaveBeenCalledWith('/');
    });

    it('drops direction overrides from the path', async () => {
        mockPathname = '/\u202Etxt.exe';
        await render(<NotFoundScreen />);
        expect(screen.getByText('/txt.exe')).toBeTruthy();
    });
});
