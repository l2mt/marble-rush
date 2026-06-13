import { describe, expect, it } from 'vitest';
import { themeForLevel, musicThemeForLevel } from '../core/LevelThemes.js';
import { VISUAL_THEMES } from '../utils/constants.js';

describe('LevelThemes', () => {
    it('maps bundled level indexes to current themes', () => {
        expect([0, 1, 2, 3].map(themeForLevel)).toEqual(['hill', 'speed', 'kaizo', 'neon']);
    });

    it('falls back to hill for unknown indexes', () => {
        expect(themeForLevel(-1)).toBe('hill');
        expect(themeForLevel(4)).toBe('hill');
        expect(themeForLevel(undefined)).toBe('hill');
    });

    it('uses the same mapping for music and visual themes', () => {
        for (let i = -1; i <= 5; i++) {
            expect(musicThemeForLevel(i)).toBe(themeForLevel(i));
        }
    });

    it('returns keys that exist in VISUAL_THEMES', () => {
        for (let i = 0; i < 4; i++) {
            expect(VISUAL_THEMES[themeForLevel(i)]).toBeTruthy();
        }
    });
});
