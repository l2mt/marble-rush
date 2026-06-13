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

        this.state = 'MENU'; // MENU, PLAY, GAME_OVER, GAME_WON
        this.menu = new Menu(this.width, this.height, (skin) => this.startGame(skin), this.storage);
        this.view.setNameFieldVisible(true);

        this.idx = 0;
        this.time = 0;
        this.paused = false;
        this.transitioning = false;
        this.transitionTimer = 0;
        this.transitionType = null;
        this.lastCheckpoint = null;
        this.lifeGainedFlash = 0;

        this.setupEventListeners();
        this.loadLevel(0);
        this.loop = this.loop.bind(this);
        this.lastTime = 0;
        requestAnimationFrame(this.loop);
    }

    setupEventListeners() {
        window.addEventListener('mousedown', (e) => {
            audio.resume();
            if (this.state === 'GAME_WON') {
                const canAdvance = this.gameWonAt && (performance.now() - this.gameWonAt) > 1500;
                if (canAdvance) this.returnToMenu();
                return;
            }
            if (this.state === 'GAME_OVER') {
                const canAdvance = this.gameOverAt && (performance.now() - this.gameOverAt) > 1500;
                if (canAdvance) this.returnToMenu();
                return;
            }
            if (this.state !== 'MENU') return;
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const mx = (e.clientX - rect.left) * scaleX;
            const my = (e.clientY - rect.top) * scaleY;
            this.menu.checkClick(mx, my);
        });

        window.addEventListener('keydown', () => audio.resume(), { once: true });
        window.addEventListener('keydown', (e) => {
            if (this.view.isTypingName()) return;
            if (e.key === 'n' || e.key === 'N') {
                const isOn = audio.toggle();
                if (isOn && this.state === 'PLAY') audio.playMusic(musicThemeForLevel(this.idx));
            }
        });
    }

    loadLevel(index) {
        this.transitioning = false;
        this.transitionTimer = 0;
        this.transitionType = null;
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

        if (this.state === 'PLAY') audio.playMusic(musicThemeForLevel(index));
    }

    startGame(skin) {
        this.view.blurNameInput();
        this.selectedSkin = skin;
        this.idx = 0;
        this.state = 'PLAY';
        this.player = null;
        this.loadLevel(this.idx);
        this.player.lives = MAX_LIVES;
        this.player.score = 0;
        this.player.setSkin(skin);
        this.input.clearBuffers();
        audio.resume();
        audio.playMusic(musicThemeForLevel(this.idx));
        this.view.setOverlayVisible(true);
        this.view.setNameFieldVisible(false);
    }

    returnToMenu() {
        this.state = 'MENU';
        this.paused = false;
        this.transitioning = false;
        this.transitionTimer = 0;
        this.transitionType = null;
        this.input.clearBuffers();
        audio.stopMusic();
        this.view.setOverlayVisible(false);
        this.view.setNameFieldVisible(true);
    }

    loop(t) {
        const dt = Math.min((t - this.lastTime) / 1000, 0.05);
        this.lastTime = t;
        this.ctx.clearRect(0, 0, this.width, this.height);

        if (this.state === 'MENU') this.runMenuFrame();
        else if (this.state === 'PLAY') this.runPlayFrame(dt);
        else if (this.state === 'GAME_OVER') this.runGameOverFrame(dt);
        else if (this.state === 'GAME_WON') this.runGameWonFrame(dt);

        requestAnimationFrame(this.loop);
    }

    runMenuFrame() {
        this.background.draw(this.ctx, this.camera);
        this.menu.draw(this.ctx);
    }

    runPlayFrame(dt) {
        if (this.input.consumePausePress()) {
            this.paused = !this.paused;
            this.input.clearBuffers();
        }
        if (this.input.consumeMenuPress()) {
            this.returnToMenu();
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
        this.background.update(dt);
        this.level.update(dt, this.player, this.particles, this.camera);
        const res = this.player.update(dt, this.input, this.level);

        this.updateCheckpoints();
        this.particles.update(dt);
        this.camera.update(this.player, this.level.width, this.level.height);
        this.view.updateDomScoreboard(this.player.score, this.time);

        if (this.transitioning) {
            this.updateTransition(dt);
        } else if (res === 'DEAD') {
            this.handlePlayerDeath();
        } else if (res === 'WIN') {
            this.handleLevelWin();
        } else if (res === 'BOSS_DEFEATED') {
            this.handleBossDefeated();
        }
    }

    updateCheckpoints() {
        for (const checkpoint of this.level.checkpoints) {
            const activatedPos = checkpoint.checkActivation(this.player.x, this.player.y, this.particles);
            if (activatedPos) this.lastCheckpoint = activatedPos;
        }
    }

    updateTransition(dt) {
        this.transitionTimer -= dt;
        if (this.transitionTimer > 0) return;

        if (this.transitionType === 'BOSS_DEFEATED') this.advanceAfterBoss();
    }

    startTransition(type, seconds) {
        this.transitioning = true;
        this.transitionType = type;
        this.transitionTimer = seconds;
    }

    handlePlayerDeath() {
        this.particles.emit(this.player.x, this.player.y, 'explosion', 20);
        audio.play('hurt');
        this.player.lives = Math.max(0, this.player.lives - 1);

        if (this.player.lives <= 0) {
            this.saveScoreIfStorage();
            this.state = 'GAME_OVER';
            this.gameOverAt = performance.now();
            audio.stopMusic();
            audio.play('boss_defeated');
            this.view.setOverlayVisible(false);
        } else if (this.lastCheckpoint) {
            this.respawnAtCheckpoint();
        } else {
            this.loadLevel(this.idx);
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
    }

    handleLevelWin() {
        this.transitioning = true;
        this.saveScoreIfStorage();
        this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
        audio.play('goal');
        if (this.idx + 1 >= LEVELS.length) {
            this.state = 'GAME_WON';
            this.gameWonAt = performance.now();
            this.transitioning = false;
            audio.stopMusic();
            this.view.setOverlayVisible(false);
        } else {
            this.idx = this.idx + 1;
            this.loadLevel(this.idx);
        }
    }

    handleBossDefeated() {
        const gainedLife = this.player.lives < MAX_LIVES;
        if (gainedLife) this.player.lives = Math.min(MAX_LIVES, this.player.lives + 1);
        this.lifeGainedFlash = gainedLife ? performance.now() : 0;
        this.player.score += 1000;
        this.saveScoreIfStorage();
        if (this.level.boss) {
            this.particles.emit(this.level.boss.x + this.level.boss.width / 2, this.level.boss.y + this.level.boss.height / 2, 'confetti', 100);
        }
        this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
        audio.play('boss_defeated');
        if (gainedLife) audio.play('powerup');
        this.startTransition('BOSS_DEFEATED', 2);
    }

    advanceAfterBoss() {
        if (this.idx + 1 >= LEVELS.length) {
            this.state = 'GAME_WON';
            this.gameWonAt = performance.now();
            this.transitioning = false;
            this.transitionTimer = 0;
            this.transitionType = null;
            audio.stopMusic();
            this.view.setOverlayVisible(false);
        } else {
            this.idx = this.idx + 1;
            this.loadLevel(this.idx);
        }
    }

    saveScoreIfStorage() {
        if (this.storage) this.storage.saveScore(this.level.name, this.player.score, this.view.currentPlayerName());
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
            this.returnToMenu();
        }
    }

    runGameWonFrame(dt) {
        this.background.draw(this.ctx, this.camera);
        this.particles.update(dt);
        this.particles.draw(this.ctx, this.camera);

        if (Math.random() < 0.1) {
            this.particles.emit(Math.random() * this.width, -10, 'confetti', 4);
        }

        this.overlays.drawWin(this.ctx, this.player, this.time);

        const canAdvance = this.gameWonAt && (performance.now() - this.gameWonAt) > 1500;
        if (canAdvance && (this.input.consumeMenuPress() || this.input.consumeJumpPress() || this.input.consumeFirePress())) {
            this.returnToMenu();
        }
    }
}
