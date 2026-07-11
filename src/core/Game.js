import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Menu } from './Menu.js';
import { Background } from './Background.js';
import { Level } from '../levels/Level.js';
import { LEVELS } from '../levels/levelData.js';
import { Player, MAX_LIVES } from '../entities/Player.js';
import { ParticleSystem } from '../entities/Particle.js';
import { StorageManager } from './StorageManager.js';
import { audio } from './Audio.js';
import { GameView } from './GameView.js';
import { Hud } from './Hud.js';
import { Overlays } from './Overlays.js';
import { musicThemeForLevel, themeForLevel } from './LevelThemes.js';
import { GameState } from './GameState.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        this.input = new Input();
        this.camera = new Camera(this.width, this.height);
        this.background = new Background(this.width, this.height);
        this.particles = new ParticleSystem();
        this.storage = new StorageManager();
        this.view = new GameView(this.storage);
        this.hud = new Hud(this.width, this.height);
        this.overlays = new Overlays(this.width, this.height);
        this.audio = audio;

        this.gameState = new GameState(this);
        this.menu = new Menu(this.width, this.height, (skin) => this.startGame(skin), this.storage);
        this.view.setNameFieldVisible(true);

        this.idx = 0;
        this.time = 0;
        this.totalTime = 0;
        this.paused = false;
        this.lastCheckpoint = null;
        this.lifeGainedFlash = 0;

        this.setupEventListeners();
        this.loadLevel(0);
        this.loop = this.loop.bind(this);
        this.lastTime = 0;
        this.rafId = requestAnimationFrame(this.loop);
    }

    setupEventListeners() {
        this._mouseDownHandler = (e) => {
            this.audio.resume();
            if (this.gameState.state === 'GAME_WON') {
                const canAdvance = this.gameWonAt && (performance.now() - this.gameWonAt) > 1500;
                if (canAdvance) this.gameState.returnToMenu();
                return;
            }
            if (this.gameState.state === 'GAME_OVER') {
                const canAdvance = this.gameOverAt && (performance.now() - this.gameOverAt) > 1500;
                if (canAdvance) this.gameState.returnToMenu();
                return;
            }
            if (this.gameState.state !== 'MENU') return;
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const mx = (e.clientX - rect.left) * scaleX;
            const my = (e.clientY - rect.top) * scaleY;
            this.menu.checkClick(mx, my);
        };
        window.addEventListener('mousedown', this._mouseDownHandler);

        this._resumeHandler = () => this.audio.resume();
        window.addEventListener('keydown', this._resumeHandler, { once: true });

        this._muteHandler = (e) => {
            if (this.view.isTypingName()) return;
            if (e.key === 'n' || e.key === 'N') {
                const isOn = this.audio.toggle();
                if (isOn && this.gameState.state === 'PLAY' && !this.paused) this.audio.playMusic(musicThemeForLevel(this.idx));
            }
        };
        window.addEventListener('keydown', this._muteHandler);
    }

    destroy() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        window.removeEventListener('mousedown', this._mouseDownHandler);
        window.removeEventListener('keydown', this._resumeHandler);
        window.removeEventListener('keydown', this._muteHandler);
        this.input.destroy();
        this.view?.destroy?.();
        this.audio?.stopMusic?.();
    }

    loadLevel(index) {
        this.gameState.transitions.cancel();
        this.time = 0;
        const prevLives = this.player ? this.player.lives : MAX_LIVES;
        const prevScore = this.player ? this.player.score : 0;
        this.level = new Level(LEVELS[index]);
        this.background.setTheme(themeForLevel(index));

        this.player = new Player(this.level.startX, this.level.startY, this.particles, audio);
        this.player.lives = prevLives;
        this.player.score = prevScore;
        if (this.selectedSkin) this.player.setSkin(this.selectedSkin);

        this.camera.x = 0;
        this.camera.y = 0;
        this.lastCheckpoint = { x: this.level.startX, y: this.level.startY };

        if (this.gameState.state === 'PLAY') this.audio.playMusic(musicThemeForLevel(index));
    }

    startGame(skin) {
        this.view.blurNameInput();
        this.selectedSkin = skin;
        this.idx = 0;
        this.totalTime = 0;
        this.gameState.state = 'PLAY';
        this.player = null;
        this.loadLevel(this.idx);
        this.player.lives = MAX_LIVES;
        this.player.score = 0;
        this.player.setSkin(skin);
        this.input.clearBuffers();
        this.audio.resume();
        this.audio.playMusic(musicThemeForLevel(this.idx));
        this.view.setOverlayVisible(true);
        this.view.setNameFieldVisible(false);
    }

    loop(t) {
        try {
            const dt = Math.min((t - this.lastTime) / 1000, 0.05);
            this.lastTime = t;
            this.ctx.clearRect(0, 0, this.width, this.height);

            if (this.gameState.state === 'MENU') this.runMenuFrame();
            else if (this.gameState.state === 'PLAY') this.runPlayFrame(dt);
            else if (this.gameState.state === 'GAME_OVER') this.runGameOverFrame(dt);
            else if (this.gameState.state === 'GAME_WON') this.runGameWonFrame(dt);
        } catch (err) {
            console.error('[Game] Fatal error:', err);
            this.paused = true;
            this.ctx.fillStyle = 'rgba(0,0,0,0.85)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.fillStyle = '#ff4444';
            this.ctx.font = '16px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('ERROR: ' + err.message, this.width / 2, this.height / 2 - 10);
            this.ctx.font = '12px monospace';
            this.ctx.fillStyle = '#aaaaaa';
            this.ctx.fillText('Check console for details', this.width / 2, this.height / 2 + 15);
            return; // Stop the loop — game is frozen with error overlay
        }
        this.rafId = requestAnimationFrame(this.loop);
    }

    runMenuFrame() {
        if (this.input.consumeMenuLeftPress()) this.menu.moveSelection(-1);
        if (this.input.consumeMenuRightPress()) this.menu.moveSelection(1);
        if (this.input.consumeMenuConfirmPress() || this.input.consumeJumpPress() || this.input.consumeFirePress()) this.menu.startSelected();
        this.background.draw(this.ctx, this.camera);
        this.menu.draw(this.ctx);
    }

    runPlayFrame(dt) {
        if (this.input.consumePausePress()) {
            this.paused = !this.paused;
            if (this.paused) {
                this.audio.pauseMusic();
            } else if (this.gameState.state === 'PLAY') {
                this.audio.resumeMusic(musicThemeForLevel(this.idx));
            }
            this.input.clearBuffers();
        }
        if (this.input.consumeMenuPress()) {
            this.gameState.returnToMenu();
            return;
        }

        if (this.paused) {
            this.drawWorld();
            this.hud.drawLevelName(this.ctx, this.level.name);
            this.hud.drawLives(this.ctx, this.player.lives, 20, 45);
            this.overlays.drawPause(this.ctx);
            return;
        }

        this.updateGameplay(dt);
        this.drawWorld();
        this.hud.drawGameplayHud(this.ctx, this.level, this.player, this.lifeGainedFlash, performance.now());
    }

    updateGameplay(dt) {
        this.time += dt;
        this.totalTime += dt;
        this.background.update(dt);
        this.level.update(dt, this.player, this.particles, this.camera);
        const res = this.player.update(dt, this.input, this.level);

        this.updateCheckpoints();
        this.particles.update(dt);
        this.camera.update(this.player, this.level.width, this.level.height, dt);
        this.view.updateDomScoreboard(this.player.score, this.totalTime);

        if (this.gameState.transitions.isActive()) {
            // During active celebration transitions, DEAD/WIN results are ignored
            // deliberately so the boss-defeat sequence always advances the level.
            if (this.gameState.transitions.update(dt)) {
                this.gameState.handleTransitionComplete(dt);
            }
        } else if (res === 'DEAD') {
            this.gameState.handlePlayerDeath();
        } else if (res === 'WIN') {
            this.gameState.handleLevelWin();
        } else if (res === 'BOSS_DEFEATED') {
            this.gameState.handleBossDefeated();
        }
    }

    updateCheckpoints() {
        for (const checkpoint of this.level.checkpoints) {
            const activatedPos = checkpoint.checkActivation(this.player.x, this.player.y, this.particles);
            if (activatedPos) this.lastCheckpoint = activatedPos;
        }
    }

    respawnAtCheckpoint() {
        this.player.x = this.lastCheckpoint.x;
        this.player.y = this.lastCheckpoint.y;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.isGrounded = false;
        this.camera.x = this.lastCheckpoint.x - this.width * 0.3;
        this.camera.y = this.lastCheckpoint.y - this.height * 0.6;
        this.camera.clampToLevel(this.level.width, this.level.height);
    }

    drawWorld() {
        this.background.draw(this.ctx, this.camera);
        this.ctx.save();
        this.level.draw(this.ctx, this.camera);
        this.player.draw(this.ctx, this.camera);
        this.particles.draw(this.ctx, this.camera);
        this.ctx.restore();
    }

    runGameOverFrame(dt) {
        this.background.draw(this.ctx, this.camera);
        this.ctx.save();
        this.level.draw(this.ctx, this.camera);
        this.particles.update(dt);
        this.particles.draw(this.ctx, this.camera);
        this.ctx.restore();
        this.overlays.drawGameOver(this.ctx, this.player, this.level);

        const canAdvance = this.gameOverAt && (performance.now() - this.gameOverAt) > 1500;
        if (canAdvance && (this.input.consumeMenuPress() || this.input.consumeJumpPress() || this.input.consumeFirePress())) {
            this.gameState.returnToMenu();
        }
    }

    runGameWonFrame(dt) {
        this.background.draw(this.ctx, this.camera);
        this.particles.update(dt);
        this.particles.draw(this.ctx, this.camera);

        if (Math.random() < 0.1) {
            this.particles.emit(Math.random() * this.width, -10, 'confetti', 4);
        }

        this.overlays.drawWin(this.ctx, this.player, this.totalTime);

        const canAdvance = this.gameWonAt && (performance.now() - this.gameWonAt) > 1500;
        if (canAdvance && (this.input.consumeMenuPress() || this.input.consumeJumpPress() || this.input.consumeFirePress())) {
            this.gameState.returnToMenu();
        }
    }
}
