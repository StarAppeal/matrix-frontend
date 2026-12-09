import React from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import PixelBitmap from '@/src/components/PixelBitmap';
import PixelWordmark from '@/src/components/PixelWordmark';
import { themeColors } from '@/src/hooks/useColors';
import { useThemeStore } from '@/src/stores/themeStore';

type Node = { props?: { style?: unknown }; children?: (Node | string)[] | null };

const countDots = () => {
    const counts = { lit: 0, unlit: 0 };
    const walk = (node: Node | string) => {
        if (typeof node === 'string') return;
        const color = StyleSheet.flatten(node.props?.style as ViewStyle)?.backgroundColor;
        if (color === themeColors.light.primary) counts.lit++;
        if (color === themeColors.light.outline) counts.unlit++;
        node.children?.forEach(walk);
    };
    const tree = screen.toJSON() as Node | Node[] | null;
    [tree ?? []].flat().forEach(walk);
    return counts;
};

const ROWS = ['X.X', '.X.', 'X..'];

beforeEach(() => {
    useThemeStore.setState({ isDark: false });
});

describe('PixelBitmap', () => {
    it('draws a lit dot for every X and a faint one for every other pixel', async () => {
        await render(<PixelBitmap rows={ROWS} />);
        expect(countDots()).toEqual({ lit: 4, unlit: 5 });
    });

    it('leaves the unlit pixels out when asked to', async () => {
        await render(<PixelBitmap rows={ROWS} showUnlit={false} />);
        expect(countDots()).toEqual({ lit: 4, unlit: 0 });
    });

    it('stays hidden from screen readers without a label', async () => {
        await render(<PixelBitmap rows={ROWS} />);
        expect((screen.toJSON() as { props: Record<string, unknown> }).props).toMatchObject({ 'aria-hidden': true });
    });

    it('is an image when it has a label', async () => {
        await render(<PixelBitmap rows={ROWS} accessibilityLabel="Smiley" />);
        expect(screen.getByLabelText('Smiley').props.accessibilityRole).toBe('image');
    });
});

describe('PixelWordmark', () => {
    it('joins the glyphs with a blank column and names itself after the text', async () => {
        await render(<PixelWordmark text="LI" />);
        // L (5 wide) + gap + I (3 wide), 7 rows; L and I have 11 lit pixels each
        expect(countDots()).toEqual({ lit: 22, unlit: 9 * 7 - 22 });
        expect(screen.getByLabelText('LI').props.accessibilityRole).toBe('image');
    });
});
