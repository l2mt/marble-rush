import { TILE_SIZE, COLORS } from '../utils/constants.js';

export class FlyingEnemy {
    constructor(x, y) {
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 24;

        // Sine wave movement
        this.amplitude = 60;   // Vertical oscillation pixels
        this.frequency = 2;    // Oscillations per second
        this.vx = 60;          // Horizontal speed
        this.time = 0;

        this.isDead = false;
        this.squishTimer = 0;
    }

    update(dt, level) {
        if (this.isDead) {
            this.squishTimer += dt;
            return;
        }

        this.time += dt;
        this.x += this.vx * dt;
        this.y = this.baseY + Math.sin(this.time * this.frequency * Math.PI * 2) * this.amplitude;

        // Bounce off walls
        if (this.x < 0 || this.x > level.width - this.width) {
            this.vx *= -1;
        }
    }

    draw(ctx, camera) {
        if (this.isDead && this.squishTimer > 0.5) return;

        const sx = this.x - camera.x;
        const sy = this.y - camera.y;

        ctx.save();
        ctx.translate(sx + this.width / 2, sy + this.height / 2);

        // Flip based on direction
        if (this.vx < 0) ctx.scale(-1, 1);

        // Bat body (purple)
        ctx.fillStyle = '#8B4789';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings (animated flapping)
        const wingFlap = Math.sin(this.time * 10) * 0.3 + 0.7;
        ctx.fillStyle = '#6B3668';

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
        ctx.fillStyle = 'red';
        ctx.beginPath();
        ctx.arc(-4, -2, 2, 0, Math.PI * 2);
        ctx.arc(4, -2, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
