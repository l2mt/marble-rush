import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Menu } from './Menu.js';
import { Background } from './Background.js';
import { Level } from '../levels/Level.js';
import { LEVELS } from '../levels/levelData.js';
import { Player, MAX_LIVES } from '../entities/Player.js';
import { ParticleSystem } from '../entities/Particle.js';
import { SKINS, UI_COLORS } from '../utils/constants.js';
import { StorageManager } from './StorageManager.js';
import { Boss } from '../entities/Boss.js';
import { audio } from './Audio.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width; this.height = canvas.height;

        this.input = new Input();
        this.camera = new Camera(this.width, this.height);
        this.background = new Background(this.width, this.height);
        this.particles = new ParticleSystem();
        this.storage = new StorageManager();

        this.state = 'MENU'; // MENU, PLAY
        this.menu = new Menu(this.width, this.height, (skin) => this.startGame(skin), this.storage);

        this.nameField = document.getElementById('nameField');
        this.nameInput = document.getElementById('playerName');
        if (this.nameInput) {
            this.nameInput.value = this.storage.getPlayerName() || '';
            const persist = () => this.storage.setPlayerName(this.nameInput.value);
            this.nameInput.addEventListener('input', persist);
            this.nameInput.addEventListener('change', persist);
            this.nameInput.addEventListener('blur', persist);
        }
        this.setNameFieldVisible(true);

        this.idx = 0;
        this.time = 0;
        this.paused = false;
        this.transitioning = false; // Prevent actions during level transition
        this.lastCheckpoint = null; // {x, y} position

        // Handle Menu Clicks
        window.addEventListener('mousedown', (e) => {
            audio.resume(); // Browser autoplay policy: unlock audio on first user interaction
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
        // Also unlock audio on any keydown
        window.addEventListener('keydown', () => audio.resume(), { once: true });
        // Toggle music/sfx with N (ignored when typing in the name input)
        window.addEventListener('keydown', (e) => {
            if (document.activeElement === this.nameInput) return;
            if (e.key === 'n' || e.key === 'N') {
                const isOn = audio.toggle();
                if (isOn && this.state === 'PLAY') audio.playMusic(this.musicThemeForLevel(this.idx));
            }
        });

        this.loadLevel(0);
        this.loop = this.loop.bind(this);
        this.lastTime = 0;
        requestAnimationFrame(this.loop);
    }

    loadLevel(index) {
        this.transitioning = false; // Reset transitioning flag
        this.time = 0; // Reset time for new level
        const prevLives = this.player ? this.player.lives : MAX_LIVES;
        const prevScore = this.player ? this.player.score : 0;
        this.level = new Level(LEVELS[index]);
        this.background.setTheme(this.themeForLevel(index));
        // Find Start Pos
        this.player = new Player(this.level.startX, this.level.startY, this.particles);
        this.player.lives = prevLives;  // Lives carry over between levels
        this.player.score = prevScore;  // Score persists across the run
        if (this.selectedSkin) this.player.setSkin(this.selectedSkin);

        // Reset Camera and Checkpoint
        this.camera.x = 0; this.camera.y = 0;
        this.lastCheckpoint = { x: this.level.startX, y: this.level.startY }; // Start position as initial checkpoint

        if (this.state === 'PLAY') audio.playMusic(this.musicThemeForLevel(index));
    }

    musicThemeForLevel(idx) {
        if (idx === 1) return 'speed';
        if (idx === 2) return 'kaizo';
        if (idx === 3) return 'neon';
        return 'hill';
    }

    themeForLevel(idx) {
        if (idx === 1) return 'speed';
        if (idx === 2) return 'kaizo';
        if (idx === 3) return 'neon';
        return 'hill';
    }

    startGame(skin) {
        if (this.nameInput) this.nameInput.blur();
        this.selectedSkin = skin;
        this.idx = 0;
        this.state = 'PLAY';
        // Reset run: player is freshly created inside loadLevel; make sure lives start at max
        this.player = null;
        this.loadLevel(this.idx);
        this.player.lives = MAX_LIVES;
        this.player.score = 0;
        this.player.setSkin(skin);
        this.input.clearBuffers();
        audio.resume();
        audio.playMusic(this.musicThemeForLevel(this.idx));
        const overlay = document.getElementById('uiOverlay');
        if (overlay) overlay.style.display = 'block';
        this.setNameFieldVisible(false);
    }

    returnToMenu() {
        this.state = 'MENU';
        this.paused = false;
        this.transitioning = false;
        this.input.clearBuffers();
        audio.stopMusic();
        const overlay = document.getElementById('uiOverlay');
        if (overlay) overlay.style.display = 'none';
        this.setNameFieldVisible(true);
    }

    setNameFieldVisible(visible) {
        if (!this.nameField) return;
        this.nameField.classList.toggle('visible', !!visible);
    }

    currentPlayerName() {
        const fromDom = this.nameInput ? this.nameInput.value.trim() : '';
        if (fromDom) {
            if (this.storage) this.storage.setPlayerName(fromDom);
            return fromDom;
        }
        return this.storage ? this.storage.getPlayerName() : '';
    }

    drawLives(ctx, x, y) {
        const lives = this.player ? this.player.lives : 0;
        const heartSize = 16;
        const spacing = 6;
        for (let i = 0; i < MAX_LIVES; i++) {
            const hx = x + i * (heartSize + spacing);
            const hy = y;
            const filled = i < lives;
            this.drawHeart(ctx, hx, hy, heartSize, filled);
        }
    }

    drawHeart(ctx, x, y, size, filled) {
        // Draw a pixel-style heart in a size x size box, top-left at (x, y)
        ctx.save();
        const fill = filled ? UI_COLORS.heart : UI_COLORS.emptyHeart;
        const stroke = filled ? UI_COLORS.heartStroke : UI_COLORS.emptyHeartStroke;
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;

        const cx = x + size / 2;
        const topY = y + size * 0.25;
        ctx.beginPath();
        // Start at bottom tip
        ctx.moveTo(cx, y + size);
        // Left curve up to top-left lobe
        ctx.bezierCurveTo(x - size * 0.1, y + size * 0.6, x, y, cx, topY);
        // Right curve from top-middle to bottom tip
        ctx.bezierCurveTo(x + size, y, x + size * 1.1, y + size * 0.6, cx, y + size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Small highlight when filled
        if (filled) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.arc(x + size * 0.32, y + size * 0.4, size * 0.1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    loop(t) {
        const dt = Math.min((t - this.lastTime) / 1000, 0.05); this.lastTime = t;
        this.ctx.clearRect(0, 0, this.width, this.height);

        if (this.state === 'MENU') {
            this.background.draw(this.ctx, this.camera);
            this.menu.draw(this.ctx);
        } else if (this.state === 'PLAY') {
            if (this.input.consumePausePress()) {
                this.paused = !this.paused;
                this.input.clearBuffers();
            }
            if (this.input.consumeMenuPress()) {
                this.returnToMenu();
                requestAnimationFrame(this.loop);
                return;
            }

            if (this.paused) {
                // Draw everything but don't update
                this.background.draw(this.ctx, this.camera);
                this.ctx.save();
                this.level.draw(this.ctx, this.camera);
                this.player.draw(this.ctx, this.camera);
                this.particles.draw(this.ctx, this.camera);
                this.ctx.restore();

                // HUD Text
                this.ctx.fillStyle = UI_COLORS.white; this.ctx.font = 'bold 18px Segoe UI';
                this.ctx.strokeStyle = UI_COLORS.black; this.ctx.lineWidth = 3;
                this.ctx.strokeText(this.level.name, 20, 30);
                this.ctx.fillText(this.level.name, 20, 30);
                this.drawLives(this.ctx, 20, 45);

                // Pause Overlay
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                this.ctx.fillRect(0, 0, this.width, this.height);
                this.ctx.fillStyle = UI_COLORS.white;
                this.ctx.font = 'bold 48px Segoe UI';
                this.ctx.textAlign = 'center';
                this.ctx.strokeStyle = UI_COLORS.black; this.ctx.lineWidth = 4;
                this.ctx.strokeText('PAUSED', this.width / 2, this.height / 2);
                this.ctx.fillText('PAUSED', this.width / 2, this.height / 2);
                this.ctx.font = '18px Segoe UI';
                this.ctx.fillText('Press P to resume · M for Main Menu', this.width / 2, this.height / 2 + 40);
                this.ctx.textAlign = 'left';
            } else {
                this.time += dt;
                this.background.update(dt);
                this.level.update(dt, this.player, this.particles, this.camera);
                const res = this.player.update(dt, this.input, this.level);

                // Check checkpoint activation
                for (const checkpoint of this.level.checkpoints) {
                    const activatedPos = checkpoint.checkActivation(this.player.x, this.player.y, this.particles);
                    if (activatedPos) {
                        this.lastCheckpoint = activatedPos;
                        // Could add sound/feedback here
                    }
                }
                this.particles.update(dt);
                this.camera.update(this.player, this.level.width, this.level.height);

                // Update UI
                const scoreEl = document.getElementById('scoreVal');
                const timeEl = document.getElementById('timeVal');
                if (scoreEl) scoreEl.innerText = this.player.score;
                if (timeEl) timeEl.innerText = this.time.toFixed(2);

                // Skip result processing during transition
                if (this.transitioning) {
                    // Still draw but don't process results
                } else if (res === 'DEAD') {
                    this.particles.emit(this.player.x, this.player.y, 'explosion', 20);
                    audio.play('hurt');
                    this.player.lives = Math.max(0, this.player.lives - 1);

                    if (this.player.lives <= 0) {
                        // Game over
                        if (this.storage) this.storage.saveScore(this.level.name, this.player.score, this.currentPlayerName());
                        this.state = 'GAME_OVER';
                        this.gameOverAt = performance.now();
                        audio.stopMusic();
                        audio.play('boss_defeated'); // Dramatic tone — same synth works for "game over"
                        const overlay = document.getElementById('uiOverlay');
                        if (overlay) overlay.style.display = 'none';
                    } else if (this.lastCheckpoint) {
                        // Respawn at last checkpoint
                        this.player.x = this.lastCheckpoint.x;
                        this.player.y = this.lastCheckpoint.y;
                        this.player.vx = 0;
                        this.player.vy = 0;
                        this.player.isGrounded = false;
                        this.camera.x = this.lastCheckpoint.x - this.width * 0.3;
                        this.camera.y = this.lastCheckpoint.y - this.height * 0.6;
                    } else {
                        this.loadLevel(this.idx);
                    }
                }
                else if (res === 'WIN' && !this.transitioning) {
                    this.transitioning = true;
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score, this.currentPlayerName());
                    this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
                    audio.play('goal');
                    if (this.idx + 1 >= LEVELS.length) {
                        this.state = 'GAME_WON';
                        this.gameWonAt = performance.now();
                        this.transitioning = false;
                        audio.stopMusic();
                        const overlay = document.getElementById('uiOverlay');
                        if (overlay) overlay.style.display = 'none';
                    } else {
                        this.idx = this.idx + 1;
                        this.loadLevel(this.idx);
                    }
                }
                else if (res === 'BOSS_DEFEATED' && !this.transitioning) {
                    this.transitioning = true;
                    const gainedLife = this.player.lives < MAX_LIVES;
                    if (gainedLife) this.player.lives = Math.min(MAX_LIVES, this.player.lives + 1);
                    this.lifeGainedFlash = gainedLife ? performance.now() : 0;
                    this.player.score += 1000; // Boss clears should count toward the run, not only persisted highscores
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score, this.currentPlayerName());
                    if (this.level.boss) {
                        this.particles.emit(this.level.boss.x + this.level.boss.width / 2, this.level.boss.y + this.level.boss.height / 2, 'confetti', 100);
                    }
                    this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
                    audio.play('boss_defeated');
                    if (gainedLife) audio.play('powerup');
                    // Show victory message and advance to next level
                    setTimeout(() => {
                        if (this.idx + 1 >= LEVELS.length) {
                            this.state = 'GAME_WON';
                            this.transitioning = false;
                            audio.stopMusic();
                            const overlay = document.getElementById('uiOverlay');
                            if (overlay) overlay.style.display = 'none';
                        } else {
                            this.idx = this.idx + 1;
                            this.loadLevel(this.idx);
                        }
                    }, 2000);
                }

                this.background.draw(this.ctx, this.camera);
                this.ctx.save();
                this.level.draw(this.ctx, this.camera);
                this.player.draw(this.ctx, this.camera);
                this.particles.draw(this.ctx, this.camera);
                this.ctx.restore();

                // HUD Text
                this.ctx.fillStyle = UI_COLORS.white; this.ctx.font = 'bold 18px Segoe UI';
                this.ctx.strokeStyle = UI_COLORS.black; this.ctx.lineWidth = 3;
                this.ctx.strokeText(this.level.name, 20, 30);
                this.ctx.fillText(this.level.name, 20, 30);

                // Lives HUD (hearts)
                this.drawLives(this.ctx, 20, 45);

                // Boss Health Bar
                if (this.level.boss && this.level.boss.health > 0) {
                    const barWidth = 200;
                    const barHeight = 20;
                    const barX = this.width - barWidth - 20;
                    const barY = 20;

                    // Background
                    this.ctx.fillStyle = UI_COLORS.hudShadow;
                    this.ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

                    // Health bar
                    const healthPercent = this.level.boss.health / this.level.boss.maxHealth;
                    this.ctx.fillStyle = healthPercent > 0.5 ? UI_COLORS.success : healthPercent > 0.25 ? UI_COLORS.warning : UI_COLORS.danger;
                    this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

                    // Border
                    this.ctx.strokeStyle = UI_COLORS.white;
                    this.ctx.lineWidth = 2;
                    this.ctx.strokeRect(barX, barY, barWidth, barHeight);

                    // Text
                    this.ctx.fillStyle = UI_COLORS.white;
                    this.ctx.font = 'bold 14px Segoe UI';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText(this.level.boss.name || 'BOSS', barX + barWidth / 2, barY - 5);
                    this.ctx.fillText(`${this.level.boss.health}/${this.level.boss.maxHealth}`, barX + barWidth / 2, barY + barHeight + 15);
                    this.ctx.textAlign = 'left';
                }

                // +1 Life flash
                if (this.lifeGainedFlash && performance.now() - this.lifeGainedFlash < 2000) {
                    const alpha = 1 - (performance.now() - this.lifeGainedFlash) / 2000;
                    this.ctx.save();
                    this.ctx.globalAlpha = alpha;
                    this.ctx.fillStyle = UI_COLORS.lifeFlash;
                    this.ctx.strokeStyle = UI_COLORS.black;
                    this.ctx.lineWidth = 3;
                    this.ctx.font = 'bold 28px Segoe UI';
                    this.ctx.textAlign = 'center';
                    this.ctx.strokeText('+1 LIFE!', this.width / 2, 80);
                    this.ctx.fillText('+1 LIFE!', this.width / 2, 80);
                    this.ctx.textAlign = 'left';
                    this.ctx.restore();
                }
            }
        } else if (this.state === 'GAME_OVER') {
            this.background.draw(this.ctx, this.camera);
            this.ctx.save();
            this.level.draw(this.ctx, this.camera);
            this.particles.update(dt);
            this.particles.draw(this.ctx, this.camera);
            this.ctx.restore();

            this.ctx.fillStyle = 'rgba(30, 0, 0, 0.75)';
            this.ctx.fillRect(0, 0, this.width, this.height);

            this.ctx.textAlign = 'center';
            this.ctx.fillStyle = UI_COLORS.gameOver;
            this.ctx.strokeStyle = UI_COLORS.black;
            this.ctx.lineWidth = 5;
            this.ctx.font = 'bold 64px Segoe UI';
            this.ctx.strokeText('GAME OVER', this.width / 2, this.height / 2 - 30);
            this.ctx.fillText('GAME OVER', this.width / 2, this.height / 2 - 30);

            this.ctx.fillStyle = UI_COLORS.white;
            this.ctx.font = 'bold 22px Segoe UI';
            this.ctx.fillText(`Score: ${this.player.score}`, this.width / 2, this.height / 2 + 20);
            this.ctx.font = '18px Segoe UI';
            this.ctx.fillText(`Reached: ${this.level.name}`, this.width / 2, this.height / 2 + 50);
            this.ctx.fillText('Press M or click to return to Main Menu', this.width / 2, this.height / 2 + 100);
            this.ctx.textAlign = 'left';

            const canAdvance = this.gameOverAt && (performance.now() - this.gameOverAt) > 1500;
            if (canAdvance && (this.input.consumeMenuPress() || this.input.consumeJumpPress() || this.input.consumeFirePress())) {
                this.returnToMenu();
            }
        } else if (this.state === 'GAME_WON') {
            this.background.draw(this.ctx, this.camera);
            this.particles.update(dt);
            this.particles.draw(this.ctx, this.camera);

            // Ambient confetti burst
            if (Math.random() < 0.1) {
                this.particles.emit(Math.random() * this.width, -10, 'confetti', 4);
            }

            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            this.ctx.fillRect(0, 0, this.width, this.height);

            this.ctx.textAlign = 'center';
            this.ctx.fillStyle = UI_COLORS.win;
            this.ctx.strokeStyle = UI_COLORS.black;
            this.ctx.lineWidth = 5;
            this.ctx.font = 'bold 56px Segoe UI';
            this.ctx.strokeText('YOU WIN!', this.width / 2, this.height / 2 - 40);
            this.ctx.fillText('YOU WIN!', this.width / 2, this.height / 2 - 40);

            this.ctx.fillStyle = UI_COLORS.white;
            this.ctx.font = 'bold 22px Segoe UI';
            this.ctx.fillText(`Final score: ${this.player.score}`, this.width / 2, this.height / 2 + 10);
            this.ctx.font = '18px Segoe UI';
            this.ctx.fillText(`Time: ${this.time.toFixed(2)}s`, this.width / 2, this.height / 2 + 40);
            this.ctx.fillText('Thanks for playing Marble Rush.', this.width / 2, this.height / 2 + 80);
            this.ctx.fillText('Press M or click to return to Main Menu', this.width / 2, this.height / 2 + 110);
            this.ctx.textAlign = 'left';

            // Accept input only after a short delay so the screen is visible
            const canAdvance = this.gameWonAt && (performance.now() - this.gameWonAt) > 1500;
            if (canAdvance && (this.input.consumeMenuPress() || this.input.consumeJumpPress() || this.input.consumeFirePress())) {
                this.returnToMenu();
            }
        }
        requestAnimationFrame(this.loop);
    }
}
