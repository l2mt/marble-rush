// Encapsulates the game state machine and transition handlers.
// Extracted from Game.js to reduce its responsibilities and
// enable isolated testing of state transitions.

import { MAX_LIVES } from '../entities/Player.js';
import { LEVELS } from '../levels/levelData.js';
import { musicThemeForLevel } from './LevelThemes.js';
import { TransitionManager } from './TransitionManager.js';

export class GameState {
    /**
     * @param {object} game The Game instance (for accessing player, particles, audio, view, etc.)
     */
    constructor(game) {
        this.game = game;
        this.state = 'MENU'; // MENU, PLAY, GAME_OVER, GAME_WON
        this.transitions = new TransitionManager();
    }

    startTransition(type, seconds) {
        this.transitions.start(type, seconds);
    }

    updateTransition(dt) {
        if (this.transitions.update(dt)) {
            const type = this.transitions.type; // stored before update cleared it
            // Reconstruct type from the return value since update() clears it.
        }
    }

    handleTransitionComplete(dt) {
        // Called after transition timer expires
        if (this.state === 'PLAY') {
            this.advanceAfterBoss();
        }
    }

    handlePlayerDeath() {
        const g = this.game;
        g.particles.emit(g.player.x, g.player.y, 'explosion', 20);
        g.audio.play('hurt');
        g.player.lives = Math.max(0, g.player.lives - 1);

        if (g.player.lives <= 0) {
            this.saveScoreIfStorage();
            this.state = 'GAME_OVER';
            g.gameOverAt = performance.now();
            g.audio.stopMusic();
            g.audio.play('boss_defeated');
            g.view.setOverlayVisible(false);
        } else if (g.lastCheckpoint) {
            g.respawnAtCheckpoint();
        } else {
            g.loadLevel(g.idx);
        }
    }

    handleLevelWin() {
        const g = this.game;
        this.transitions.start('WIN', 0);
        this.saveScoreIfStorage();
        g.particles.emit(g.player.x, g.player.y, 'confetti', 50);
        g.audio.play('goal');
        if (g.idx + 1 >= LEVELS.length) {
            this.state = 'GAME_WON';
            g.gameWonAt = performance.now();
            this.transitions.cancel();
            g.audio.stopMusic();
            g.view.setOverlayVisible(false);
        } else {
            g.idx = g.idx + 1;
            g.loadLevel(g.idx);
        }
    }

    handleBossDefeated() {
        const g = this.game;
        const gainedLife = g.player.lives < MAX_LIVES;
        if (gainedLife) g.player.lives = Math.min(MAX_LIVES, g.player.lives + 1);
        g.lifeGainedFlash = gainedLife ? performance.now() : 0;
        g.player.score += 1000;
        this.saveScoreIfStorage();
        if (g.level.boss) {
            g.particles.emit(g.level.boss.x + g.level.boss.width / 2, g.level.boss.y + g.level.boss.height / 2, 'confetti', 100);
        }
        g.particles.emit(g.player.x, g.player.y, 'confetti', 50);
        g.audio.play('boss_defeated');
        if (gainedLife) g.audio.play('powerup');
        this.transitions.start('BOSS_DEFEATED', 2);
    }

    advanceAfterBoss() {
        const g = this.game;
        if (g.idx + 1 >= LEVELS.length) {
            this.state = 'GAME_WON';
            g.gameWonAt = performance.now();
            this.transitions.cancel();
            g.audio.stopMusic();
            g.view.setOverlayVisible(false);
        } else {
            g.idx = g.idx + 1;
            g.loadLevel(g.idx);
        }
    }

    returnToMenu() {
        const g = this.game;
        this.state = 'MENU';
        g.paused = false;
        this.transitions.cancel();
        g.input.clearBuffers();
        g.audio.stopMusic();
        g.view.setOverlayVisible(false);
        g.view.setNameFieldVisible(true);
    }

    saveScoreIfStorage() {
        const g = this.game;
        if (g.storage) g.storage.saveScore(g.level.name, g.player.score, g.view.currentPlayerName());
    }
}
