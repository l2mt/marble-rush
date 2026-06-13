import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../core/Game.js';
import { MAX_LIVES } from '../entities/Player.js';

function makeGame(overrides = {}) {
    const game = Object.create(Game.prototype);
    Object.assign(game, {
        width: 800,
        height: 600,
        idx: 0,
        state: 'PLAY',
        transitioning: false,
        transitionTimer: 0,
        transitionType: null,
        time: 12.34,
        player: { x: 10, y: 20, vx: 5, vy: 6, isGrounded: true, lives: 1, score: 100 },
        level: { name: 'Test Level', boss: null },
        particles: { emit: vi.fn() },
        camera: { x: 0, y: 0 },
        storage: { saveScore: vi.fn() },
        view: {
            currentPlayerName: vi.fn(() => 'Tester'),
            setOverlayVisible: vi.fn(),
            setNameFieldVisible: vi.fn()
        },
        input: { clearBuffers: vi.fn() },
        loadLevel: vi.fn(),
        ...overrides
    });
    return game;
}

describe('Game logic extracted from loop', () => {
    beforeEach(() => {
        vi.spyOn(performance, 'now').mockReturnValue(12345);
    });

    it('saves score and enters GAME_OVER when player dies with no lives left', () => {
        const game = makeGame({ player: { x: 10, y: 20, lives: 1, score: 777 } });

        game.handlePlayerDeath();

        expect(game.player.lives).toBe(0);
        expect(game.state).toBe('GAME_OVER');
        expect(game.gameOverAt).toBe(12345);
        expect(game.storage.saveScore).toHaveBeenCalledWith('Test Level', 777, 'Tester');
        expect(game.view.setOverlayVisible).toHaveBeenCalledWith(false);
    });

    it('respawns at checkpoint instead of ending game when lives remain', () => {
        const game = makeGame({
            player: { x: 100, y: 200, vx: 5, vy: 6, isGrounded: true, lives: 2, score: 50 },
            lastCheckpoint: { x: 300, y: 400 }
        });

        game.handlePlayerDeath();

        expect(game.state).toBe('PLAY');
        expect(game.player.lives).toBe(1);
        expect(game.player.x).toBe(300);
        expect(game.player.y).toBe(400);
        expect(game.player.vx).toBe(0);
        expect(game.player.vy).toBe(0);
        expect(game.player.isGrounded).toBe(false);
    });

    it('boss defeat grants score, optional life, saves score, and starts a frame-based transition', () => {
        const game = makeGame({
            player: { x: 10, y: 20, lives: MAX_LIVES - 1, score: 500 },
            level: { name: 'Boss Level', boss: { x: 100, y: 120, width: 80, height: 80 } }
        });

        game.handleBossDefeated();

        expect(game.player.lives).toBe(MAX_LIVES);
        expect(game.player.score).toBe(1500);
        expect(game.storage.saveScore).toHaveBeenCalledWith('Boss Level', 1500, 'Tester');
        expect(game.transitioning).toBe(true);
        expect(game.transitionType).toBe('BOSS_DEFEATED');
        expect(game.transitionTimer).toBe(2);
    });

    it('returnToMenu cancels pending transitions', () => {
        const game = makeGame({ transitioning: true, transitionTimer: 1.5, transitionType: 'BOSS_DEFEATED' });

        game.returnToMenu();

        expect(game.state).toBe('MENU');
        expect(game.transitioning).toBe(false);
        expect(game.transitionTimer).toBe(0);
        expect(game.transitionType).toBeNull();
        expect(game.view.setOverlayVisible).toHaveBeenCalledWith(false);
        expect(game.view.setNameFieldVisible).toHaveBeenCalledWith(true);
    });

    it('updateTransition advances only after the timer expires', () => {
        const advanceAfterBoss = vi.fn();
        const game = makeGame({ transitionType: 'BOSS_DEFEATED', transitionTimer: 0.5, advanceAfterBoss });

        game.updateTransition(0.25);
        expect(advanceAfterBoss).not.toHaveBeenCalled();
        expect(game.transitionTimer).toBeCloseTo(0.25);

        game.updateTransition(0.25);
        expect(advanceAfterBoss).toHaveBeenCalledTimes(1);
    });
});
