import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Menu } from './Menu.js';
import { Background } from './Background.js';
import { Level } from '../levels/Level.js';
import { LEVELS } from '../levels/levelData.js';
import { Player } from '../entities/Player.js';
import { ParticleSystem } from '../entities/Particle.js';
import { SKINS } from '../utils/constants.js';
import { StorageManager } from './StorageManager.js';
import { Boss } from '../entities/Boss.js';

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

        this.idx = 0;
        this.time = 0;
        this.paused = false;
        this.transitioning = false; // Prevent actions during level transition
        this.lastCheckpoint = null; // {x, y} position

        // Handle Menu Clicks
        window.addEventListener('mousedown', (e) => {
            if (this.state !== 'MENU') return;
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const mx = (e.clientX - rect.left) * scaleX;
            const my = (e.clientY - rect.top) * scaleY;
            this.menu.checkClick(mx, my);
        });

        this.loadLevel(0);
        this.loop = this.loop.bind(this);
        this.lastTime = 0;
        requestAnimationFrame(this.loop);
    }

    loadLevel(index) {
        this.transitioning = false; // Reset transitioning flag
        this.time = 0; // Reset time for new level
        this.level = new Level(LEVELS[index]);
        // Find Start Pos
        this.player = new Player(this.level.startX, this.level.startY, this.particles);
        if (this.selectedSkin) this.player.setSkin(this.selectedSkin);

        // Reset Camera and Checkpoint
        this.camera.x = 0; this.camera.y = 0;
        this.lastCheckpoint = { x: this.level.startX, y: this.level.startY }; // Start position as initial checkpoint
    }

    startGame(skin) {
        this.selectedSkin = skin;
        this.player.setSkin(skin);
        this.state = 'PLAY';
        const overlay = document.getElementById('uiOverlay');
        if (overlay) overlay.style.display = 'block';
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
                this.ctx.fillStyle = 'white'; this.ctx.font = 'bold 18px Segoe UI';
                this.ctx.strokeStyle = 'black'; this.ctx.lineWidth = 3;
                this.ctx.strokeText(this.level.name, 20, 30);
                this.ctx.fillText(this.level.name, 20, 30);

                // Pause Overlay
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                this.ctx.fillRect(0, 0, this.width, this.height);
                this.ctx.fillStyle = 'white';
                this.ctx.font = 'bold 48px Segoe UI';
                this.ctx.textAlign = 'center';
                this.ctx.strokeStyle = 'black'; this.ctx.lineWidth = 4;
                this.ctx.strokeText('PAUSED', this.width / 2, this.height / 2);
                this.ctx.fillText('PAUSED', this.width / 2, this.height / 2);
                this.ctx.textAlign = 'left';
            } else {
                this.time += dt;
                this.background.update(dt);
                this.level.update(dt, this.player, this.particles);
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
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score);
                    this.particles.emit(this.player.x, this.player.y, 'explosion', 20);

                    // Respawn at last checkpoint instead of reloading level
                    if (this.lastCheckpoint) {
                        this.player.x = this.lastCheckpoint.x;
                        this.player.y = this.lastCheckpoint.y;
                        this.player.vx = 0;
                        this.player.vy = 0;
                        this.player.isGrounded = false;
                        // Reset camera to checkpoint area
                        this.camera.x = this.lastCheckpoint.x - this.width * 0.3;
                        this.camera.y = this.lastCheckpoint.y - this.height * 0.6;
                    } else {
                        // Fallback to level reload if no checkpoint
                        this.loadLevel(this.idx);
                    }
                }
                else if (res === 'WIN') {
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score);
                    this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
                    this.idx = (this.idx + 1) % LEVELS.length;
                    this.loadLevel(this.idx);
                }
                else if (res === 'BOSS_DEFEATED') {
                    if (this.transitioning) return; // Prevent multiple transitions
                    this.transitioning = true;
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score + 1000); // Bonus for defeating boss
                    this.particles.emit(this.level.boss.x + this.level.boss.width / 2, this.level.boss.y + this.level.boss.height / 2, 'confetti', 100);
                    this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
                    // Show victory message and advance to next level
                    setTimeout(() => {
                        this.idx = (this.idx + 1) % LEVELS.length;
                        this.loadLevel(this.idx);
                    }, 2000); // 2 second delay to show victory
                }

                this.background.draw(this.ctx, this.camera);
                this.ctx.save();
                this.level.draw(this.ctx, this.camera);
                this.player.draw(this.ctx, this.camera);
                this.particles.draw(this.ctx, this.camera);
                this.ctx.restore();

                // HUD Text
                this.ctx.fillStyle = 'white'; this.ctx.font = 'bold 18px Segoe UI';
                this.ctx.strokeStyle = 'black'; this.ctx.lineWidth = 3;
                this.ctx.strokeText(this.level.name, 20, 30);
                this.ctx.fillText(this.level.name, 20, 30);

                // Boss Health Bar
                if (this.level.boss && this.level.boss.health > 0) {
                    const barWidth = 200;
                    const barHeight = 20;
                    const barX = this.width - barWidth - 20;
                    const barY = 20;

                    // Background
                    this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
                    this.ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

                    // Health bar
                    const healthPercent = this.level.boss.health / this.level.boss.maxHealth;
                    this.ctx.fillStyle = healthPercent > 0.5 ? '#00FF00' : healthPercent > 0.25 ? '#FFFF00' : '#FF0000';
                    this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

                    // Border
                    this.ctx.strokeStyle = 'white';
                    this.ctx.lineWidth = 2;
                    this.ctx.strokeRect(barX, barY, barWidth, barHeight);

                    // Text
                    this.ctx.fillStyle = 'white';
                    this.ctx.font = 'bold 14px Segoe UI';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText('THE CRUSHER', barX + barWidth / 2, barY - 5);
                    this.ctx.fillText(`${this.level.boss.health}/${this.level.boss.maxHealth}`, barX + barWidth / 2, barY + barHeight + 15);
                    this.ctx.textAlign = 'left';
                }
            }
        }
        requestAnimationFrame(this.loop);
    }
}
