import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LegalPage from '@/src/components/LegalPage';
import i18n from '@/src/i18n';
import { PRIVACY } from '@/src/legal/privacy';

const mockRouter = { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/src/components/themed/ThemedBackground', () => ({ children }: { children: React.ReactNode }) => children);

beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('en');
});

describe('LegalPage', () => {
    it('renders the document in the current language', async () => {
        await render(<LegalPage content={PRIVACY} />);
        expect(screen.getByText('Privacy policy')).toBeTruthy();
        expect(screen.getByText('4. Server logs')).toBeTruthy();
    });

    it('switches to German', async () => {
        await i18n.changeLanguage('de');
        await render(<LegalPage content={PRIVACY} />);
        expect(screen.getByText('Datenschutzerklärung')).toBeTruthy();
        expect(screen.queryByText(/German version is legally binding/)).toBeNull();
    });

    it('renders list blocks item by item', async () => {
        await render(<LegalPage content={PRIVACY} />);
        expect(screen.getByText('optionally your Last.fm username')).toBeTruthy();
    });

    it('goes back when there is history, otherwise to the start page', async () => {
        await render(<LegalPage content={PRIVACY} />);

        mockRouter.canGoBack.mockReturnValue(false);
        await fireEvent.press(screen.getByLabelText('Back'));
        expect(mockRouter.replace).toHaveBeenCalledWith('/');

        mockRouter.canGoBack.mockReturnValue(true);
        await fireEvent.press(screen.getByLabelText('Back'));
        expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });
});
