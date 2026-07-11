import { TILE_SIZE } from '../utils/constants.js';
import { drawSprite } from '../utils/spriteAssets.js';
import { Entity } from './Entity.js';

export class FlyingEnemy extends Entity {
    constructor(x, y) {
        super(x, y, 32, 24);
        this.baseX = x;
        this.baseY = y;

        // Sine wave movement
        this.amplitude = 60;   // Vertical oscillation pixels
        this.frequency = 2;    // Oscillations per second
        this.vx = 60;          // Horizontal speed
        this.time = 0;

        this.isDead = false;
        this.squishTimer = 0;
    }

    update(dt, ctx) {
        const { level } = ctx;
        if (this.isDead) {
            this.squishTimer += dt;
            return;
        }

        this.time += dt;
        this.x += this.vx * dt;
        this.y = this.baseY + Math.sin(this.time * this.frequency * Math.PI * 2) * this.amplitude;

        // Bounce off walls
        if (this.x < 0 || this.x > level.width - this.width) {
            this.x = Math.max(0, Math.min(this.x, level.width - this.width));
            this.vx *= -1;
        }
    }

    draw(ctx, camera, theme = null) {
        if (this.isDead && this.squishTimer > 0.5) return;

        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        if (drawSprite(ctx, 'enemyFlying', sx - 8, sy - 12, this.width + 16, this.height + 24, { flipX: this.vx < 0 })) return;

        ctx.save();
        ctx.translate(sx + this.width / 2, sy + this.height / 2);

        // Flip based on direction
        if (this.vx < 0) ctx.scale(-1, 1);

        // Bat/drone body
        ctx.fillStyle = theme ? theme.accent : '#8B4789';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings (animated flapping)
        const wingFlap = Math.sin(this.time * 10) * 0.3 + 0.7;
        ctx.fillStyle = theme ? theme.tileBodyDark : '#6B3668';

        // Left wing
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(-15 * wingFlap, -8);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();

        // Right wing
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(15 * wingFlap, -8);
        ctx.lineTo(10, 2);
        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = theme ? theme.hazard : 'red';
        ctx.beginPath();
        ctx.arc(-4, -2, 2, 0, Math.PI * 2);
        ctx.arc(4, -2, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
