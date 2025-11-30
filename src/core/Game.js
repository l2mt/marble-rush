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

        // Handle Menu Clicks
        window.onmousedown = (e) => {
            if (this.state !== 'MENU') return;
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const mx = (e.clientX - rect.left) * scaleX;
            const my = (e.clientY - rect.top) * scaleY;
            this.menu.checkClick(mx, my);
        };

        this.loadLevel(0);
        this.loop = this.loop.bind(this);
        this.lastTime = 0;
        requestAnimationFrame(this.loop);
    }

    loadLevel(index) {
        this.level = new Level(LEVELS[index]);
        // Find Start Pos
        this.player = new Player(this.level.startX, this.level.startY, this.particles);
        if (this.selectedSkin) this.player.setSkin(this.selectedSkin);

        // Reset Camera
        this.camera.x = 0; this.camera.y = 0;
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
                this.level.update(dt);
                const res = this.player.update(dt, this.input, this.level);
                this.particles.update(dt);
                this.camera.update(this.player, this.level.width, this.level.height);

                // Update UI
                const scoreEl = document.getElementById('scoreVal');
                const timeEl = document.getElementById('timeVal');
                if (scoreEl) scoreEl.innerText = this.player.score;
                if (timeEl) timeEl.innerText = this.time.toFixed(2);

                if (res === 'DEAD') {
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score);
                    this.particles.emit(this.player.x, this.player.y, 'explosion', 20);
                    this.loadLevel(this.idx);
                }
                else if (res === 'WIN') {
                    if (this.storage) this.storage.saveScore(this.level.name, this.player.score);
                    this.particles.emit(this.player.x, this.player.y, 'confetti', 50);
                    this.idx = (this.idx + 1) % LEVELS.length;
                    this.loadLevel(this.idx);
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
            }
        }
        requestAnimationFrame(this.loop);
    }
}
