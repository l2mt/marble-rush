import { TILE_SIZE, COLORS } from '../utils/constants.js';
import { drawSprite } from '../utils/spriteAssets.js';
import { Entity } from './Entity.js';

export class Enemy extends Entity {
    constructor(x, y) {
        super(x, y, TILE_SIZE, TILE_SIZE);
        this.speed = 80; this.direction = 1; this.vx = this.speed; this.color = COLORS.enemy; this.isDead = false;
        this.squishTimer = 0;
    }
    update(dt, ctx) {
        const { level } = ctx;
        if (this.isDead) {
            this.squishTimer += dt;
            return;
        }
        const isBlocked = (direction) => {
            const lookAheadX = direction > 0 ? this.x + this.width + 1 : this.x - 1;
            const wall = level.getTileAt(lookAheadX, this.y + this.height / 2);
            const floor = level.getTileAt(lookAheadX, this.y + this.height + 1);
            return (wall && wall.type === 1) || (!floor || floor.type === 0);
        };

        if (isBlocked(this.direction)) {
            if (isBlocked(-this.direction)) {
                this.vx = 0;
                return;
            }
            this.direction *= -1;
        }

        this.vx = this.direction * this.speed;
        this.x += this.vx * dt;
    }
    draw(ctx, camera, theme = null) {
        if (this.isDead && this.squishTimer > 0.5) return; // Hide after squish
        const sx = this.x - camera.x; const sy = this.y - camera.y;

        // Squash effect
        const h = this.isDead ? this.height / 2 : this.height;
        const yOff = this.isDead ? this.height / 2 : 0;
        if (drawSprite(ctx, 'enemyBlock', sx - 5, sy + yOff - 5, this.width + 10, h + 10, { flipX: this.vx < 0 })) return;

        const body = theme ? theme.accent : this.color;
        const shadow = theme ? theme.tileBodyDark : this.color;
        ctx.fillStyle = shadow;
        ctx.fillRect(sx + 2, sy + 9 + yOff, this.width - 4, h - 9);
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.roundRect(sx + 3, sy + 5 + yOff, this.width - 6, h - 5, 6);
        ctx.fill();
        ctx.fillStyle = shadow;
        ctx.fillRect(sx + 7, sy + h + yOff - 6, 8, 5);
        ctx.fillRect(sx + this.width - 15, sy + h + yOff - 6, 8, 5);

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
