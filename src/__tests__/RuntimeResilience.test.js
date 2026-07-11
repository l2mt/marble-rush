import { afterEach, describe, expect, it } from 'vitest';
import { StorageManager } from '../core/StorageManager.js';
import { assetUrl, BACKGROUND_IMAGES, SPRITE_IMAGES } from '../utils/constants.js';

const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

afterEach(() => {
    Object.defineProperty(window, 'localStorage', localStorageDescriptor);
});

describe('runtime resilience', () => {
    it('uses asset paths that remain inside a relative Vite deployment', () => {
        expect(assetUrl('backgrounds/green-hill.png', '/')).toBe('/assets/backgrounds/green-hill.png');
        expect(assetUrl('backgrounds/green-hill.png', './')).toBe('./assets/backgrounds/green-hill.png');

        const productionSources = [
            assetUrl('backgrounds/green-hill.png', './'),
            assetUrl('sprites/processed/enemy-block.png', './')
        ];

        for (const source of productionSources) {
            expect(source).toMatch(/^\.\/assets\//);
            expect(new URL(source, 'https://example.test/marble-rush/').pathname)
                .toMatch(/^\/marble-rush\/assets\//);
        }

        const runtimeSources = [...Object.values(BACKGROUND_IMAGES), ...Object.values(SPRITE_IMAGES)];
        expect(runtimeSources.every(source => source.includes('/assets/'))).toBe(true);
    });

    it('preserves explicitly injected storage values, including null', () => {
        const injectedStorage = { getItem: () => null, setItem: () => {} };

        expect(new StorageManager(injectedStorage).storage).toBe(injectedStorage);
        expect(new StorageManager(null).storage).toBeNull();
    });

    it('falls back to in-memory behavior when reading localStorage is blocked', () => {
        Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() {
                throw new DOMException('Access denied', 'SecurityError');
            }
        });

        expect(() => new StorageManager()).not.toThrow();
        const storage = new StorageManager();
        expect(storage.getHighScores()).toEqual([]);
        expect(storage.getPlayerName()).toBe('');
        expect(() => storage.setPlayerName('Ada')).not.toThrow();
        expect(() => storage.saveScore('Level 1', 100, 'Ada')).not.toThrow();
    });
});
