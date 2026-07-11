import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../core/Game.js';
import { MAX_LIVES } from '../entities/Player.js';
import { GameState } from '../core/GameState.js';

function makeGame(overrides = {}) {
    const game = Object.create(Game.prototype);
    const gameState = new GameState(game);
    Object.assign(game, {
        width: 800,
        height: 600,
        idx: 0,
        time: 12.34,
        lastCheckpoint: null,
        lifeGainedFlash: 0,
        player: { x: 10, y: 20, vx: 5, vy: 6, isGrounded: true, lives: 1, score: 100 },
        level: { name: 'Test Level', boss: null },
        particles: { emit: vi.fn() },
        audio: {
            play: vi.fn(),
            playMusic: vi.fn(),
            stopMusic: vi.fn(),
            resume: vi.fn(),
            toggle: vi.fn(() => true)
        },
        camera: { x: 0, y: 0 },
        storage: { saveScore: vi.fn() },
        view: {
            currentPlayerName: vi.fn(() => 'Tester'),
            isTypingName: vi.fn(() => false),
            setOverlayVisible: vi.fn(),
            setNameFieldVisible: vi.fn()
        },
        input: { clearBuffers: vi.fn() },
        loadLevel: vi.fn(),
        respawnAtCheckpoint: vi.fn(),
        gameState,
        ...overrides
    });
    // Ensure player is on the game object even if overridden
    if (!game.player) game.player = { x: 10, y: 20, vx: 5, vy: 6, isGrounded: true, lives: 1, score: 100 };
    return game;
}

describe('Game logic extracted from loop', () => {
    beforeEach(() => {
        vi.spyOn(performance, 'now').mockReturnValue(12345);
    });

    it('saves score and enters GAME_OVER when player dies with no lives left', () => {
        const game = makeGame({ player: { x: 10, y: 20, lives: 1, score: 777 } });
        game.gameState.state = 'PLAY';

        game.gameState.handlePlayerDeath();

        expect(game.player.lives).toBe(0);
        expect(game.gameState.state).toBe('GAME_OVER');
        expect(game.gameOverAt).toBe(12345);
        expect(game.storage.saveScore).toHaveBeenCalledWith('Test Level', 777, 'Tester');
        expect(game.view.setOverlayVisible).toHaveBeenCalledWith(false);
    });

    it('respawns at checkpoint instead of ending game when lives remain', () => {
        const game = makeGame({
            player: { x: 100, y: 200, vx: 5, vy: 6, isGrounded: true, lives: 2, score: 50 },
            lastCheckpoint: { x: 300, y: 400 }
        });
        game.gameState.state = 'PLAY';

        game.gameState.handlePlayerDeath();

        expect(game.gameState.state).toBe('PLAY');
        expect(game.player.lives).toBe(1);
        // respawnAtCheckpoint should have been called
        expect(game.respawnAtCheckpoint).toHaveBeenCalled();
    });

    it('boss defeat grants score, optional life, and starts a frame-based transition without saving mid-run', () => {
        const game = makeGame({
            player: { x: 10, y: 20, lives: MAX_LIVES - 1, score: 500 },
            level: { name: 'Boss Level', boss: { x: 100, y: 120, width: 80, height: 80 } }
        });

        game.gameState.handleBossDefeated();

        expect(game.player.lives).toBe(MAX_LIVES);
        expect(game.player.score).toBe(1500);
        expect(game.storage.saveScore).not.toHaveBeenCalled();
        expect(game.gameState.transitions.isActive()).toBe(true);
    });

    it('returnToMenu cancels pending transitions and resets to MENU', () => {
        const game = makeGame();
        game.gameState.transitions.start('BOSS_DEFEATED', 2);
        game.gameState.state = 'PLAY';

        game.gameState.returnToMenu();

        expect(game.gameState.state).toBe('MENU');
        expect(game.gameState.transitions.isActive()).toBe(false);
        expect(game.view.setOverlayVisible).toHaveBeenCalledWith(false);
        expect(game.view.setNameFieldVisible).toHaveBeenCalledWith(true);
    });

    it('returnToMenu saves an in-progress run score before returning to menu', () => {
        const game = makeGame({ player: { x: 10, y: 20, lives: 2, score: 250 } });
        game.gameState.state = 'PLAY';

        game.gameState.returnToMenu();

        expect(game.storage.saveScore).toHaveBeenCalledWith('Test Level', 250, 'Tester');
    });

    it('does not restart music from mute toggle while paused', () => {
        const game = makeGame({ paused: true });
        game.gameState.state = 'PLAY';
        Game.prototype.setupEventListeners.call(game);

        try {
            game._muteHandler(new KeyboardEvent('keydown', { key: 'n' }));

            expect(game.audio.toggle).toHaveBeenCalled();
            expect(game.audio.playMusic).not.toHaveBeenCalled();
        } finally {
            window.removeEventListener('mousedown', game._mouseDownHandler);
            window.removeEventListener('keydown', game._resumeHandler);
            window.removeEventListener('keydown', game._muteHandler);
        }
    });

    it('updateTransition completes after timer expires', () => {
        const game = makeGame();
        game.gameState.transitions.start('BOSS_DEFEATED', 0.5);
        expect(game.gameState.transitions.isActive()).toBe(true);

        // Not yet expired
        const result1 = game.gameState.transitions.update(0.25);
        expect(result1).toBe(false);
        expect(game.gameState.transitions.isActive()).toBe(true);

        // Now expired
        const result2 = game.gameState.transitions.update(0.25);
        expect(result2).toBe(true);
        expect(game.gameState.transitions.isActive()).toBe(false);
    });
});
