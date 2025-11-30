import { TILE_SIZE, COLORS } from '../utils/constants.js';

export class Enemy {
    constructor(x, y) {
        this.x = x; this.y = y; this.width = TILE_SIZE; this.height = TILE_SIZE;
        this.vx = 80; this.color = COLORS.enemy; this.isDead = false;
        this.squishTimer = 0;
    }
    update(dt, level) {
        if (this.isDead) {
            this.squishTimer += dt;
            return;
        }
        this.x += this.vx * dt;
        const lookAheadX = this.vx > 0 ? this.x + this.width + 1 : this.x - 1;
        const wall = level.getTileAt(lookAheadX, this.y + this.height / 2);
        const floor = level.getTileAt(lookAheadX, this.y + this.height + 1);
        // Smart Turn: Turn if wall OR if floor ends
        if ((wall && wall.type === 1) || (!floor || floor.type === 0)) this.vx *= -1;
    }
    draw(ctx, camera) {
        if (this.isDead && this.squishTimer > 0.5) return; // Hide after squish
        const sx = this.x - camera.x; const sy = this.y - camera.y;

        // Squash effect
        const h = this.isDead ? this.height / 2 : this.height;
        const yOff = this.isDead ? this.height / 2 : 0;

        ctx.fillStyle = this.color;
        ctx.fillRect(sx, sy + 5 + yOff, this.width, h - 5);

        if (!this.isDead) {
            ctx.fillStyle = 'white';
            const dir = this.vx > 0 ? 4 : -4;
            ctx.beginPath(); ctx.arc(sx + 10 + dir, sy + 15, 5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(sx + 30 + dir, sy + 15, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath(); ctx.arc(sx + 10 + dir + (this.vx > 0 ? 2 : -2), sy + 15, 2, 0, Math.PI * 2);
            ctx.arc(sx + 30 + dir + (this.vx > 0 ? 2 : -2), sy + 15, 2, 0, Math.PI * 2); ctx.fill();
        }
    }
}
