import React from 'react';
import { render, screen } from '@testing-library/react-native';
import GuestApiCard, { guestCurlExamples } from '@/src/components/GuestApiCard';
import { hoursLeft } from '@/src/utils/guestSession';
import '@/src/i18n';

describe('GuestApiCard', () => {
    it('builds ready-to-run curl commands with the demo key', () => {
        const examples = guestCurlExamples('https://matrix.example/api', 'lmx_demo', 'Hi!');

        expect(examples.text).toContain('curl -X POST https://matrix.example/api/v1/display/text');
        expect(examples.text).toContain('-H "Authorization: Bearer lmx_demo"');
        expect(examples.text).toContain(`-d '{"text":"Hi!","color":"#ff8800"}'`);
        expect(examples.image).toContain('"https://matrix.example/api/v1/display/image?fit=cover"');
        expect(examples.image).toContain('--data-binary @image.png');
    });

    it('shows the commands with the key', async () => {
        await render(<GuestApiCard apiKey="lmx_demo" />);
        expect(screen.getByText('Try the API')).toBeTruthy();
        expect(screen.getAllByText(/Bearer lmx_demo/)).toHaveLength(2);
    });

    it('explains a missing key instead of showing broken commands', async () => {
        await render(<GuestApiCard apiKey={null} />);
        expect(screen.getByText(/only shown once/)).toBeTruthy();
        expect(screen.queryByText(/curl/)).toBeNull();
    });
});

describe('hoursLeft', () => {
    const now = Date.parse('2026-11-04T12:00:00Z');

    it('rounds up and never goes below zero', () => {
        expect(hoursLeft('2026-11-05T11:30:00Z', now)).toBe(24);
        expect(hoursLeft('2026-11-04T12:00:01Z', now)).toBe(1);
        expect(hoursLeft('2026-11-04T11:00:00Z', now)).toBe(0);
        expect(hoursLeft(undefined, now)).toBe(0);
    });
});
