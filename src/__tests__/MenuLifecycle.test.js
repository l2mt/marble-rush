import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../core/Game.js';
import { GameView } from '../core/GameView.js';
import { Input } from '../core/Input.js';
import { Menu } from '../core/Menu.js';
import { SKINS } from '../utils/constants.js';
import { setupGameDOM } from './setup.js';

describe('menu keyboard controls', () => {
    let input;

    beforeEach(() => {
        input = new Input();
    });

    afterEach(() => {
        input.destroy();
    });

    it('emits one menu navigation press for an arrow-key hold', () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));

        expect(input.consumeMenuRightPress()).toBe(true);
        expect(input.consumeMenuRightPress()).toBe(false);

        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(input.consumeMenuRightPress()).toBe(true);
    });

    it('emits one confirmation press for an Enter-key hold', () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

        expect(input.consumeMenuConfirmPress()).toBe(true);
        expect(input.consumeMenuConfirmPress()).toBe(false);
    });

    it('starts the selected skin through the menu API', () => {
        const onStart = vi.fn();
        const menu = new Menu(800, 600, onStart, null);

        menu.moveSelection(-1);
        menu.startSelected();

        expect(onStart).toHaveBeenCalledWith(SKINS.RED);
    });

    it('routes menu navigation and confirmation from the game frame', () => {
        const game = Object.create(Game.prototype);
        game.input = {
            consumeMenuLeftPress: vi.fn(() => false),
            consumeMenuRightPress: vi.fn(() => true),
            consumeMenuConfirmPress: vi.fn(() => true),
            consumeJumpPress: vi.fn(() => true),
            consumeFirePress: vi.fn(() => false)
        };
        game.menu = { moveSelection: vi.fn(), startSelected: vi.fn(), draw: vi.fn() };
        game.background = { draw: vi.fn() };
        game.ctx = {};
        game.camera = {};

        Game.prototype.runMenuFrame.call(game);

        expect(game.menu.moveSelection).toHaveBeenCalledWith(1);
        expect(game.menu.startSelected).toHaveBeenCalledTimes(1);
    });
});

describe('view and game teardown', () => {
    beforeEach(() => {
        setupGameDOM();
    });

    it('removes player-name listeners when the view is destroyed', () => {
        const storage = { getPlayerName: vi.fn(() => ''), setPlayerName: vi.fn() };
        const view = new GameView(storage);
        storage.setPlayerName.mockClear();

        view.destroy();
        document.getElementById('playerName').dispatchEvent(new Event('input'));

        expect(storage.setPlayerName).not.toHaveBeenCalled();
    });

    it('stops music alongside the existing game teardown', () => {
        const game = Object.create(Game.prototype);
        const cancelAnimationFrame = vi.fn();
        vi.stubGlobal('cancelAnimationFrame', cancelAnimationFrame);
        game.rafId = 7;
        game._mouseDownHandler = () => {};
        game._resumeHandler = () => {};
        game._muteHandler = () => {};
        game.input = { destroy: vi.fn() };
        game.view = { destroy: vi.fn() };
        game.audio = { stopMusic: vi.fn() };

        Game.prototype.destroy.call(game);

        expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
        expect(game.input.destroy).toHaveBeenCalled();
        expect(game.view.destroy).toHaveBeenCalled();
        expect(game.audio.stopMusic).toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});
