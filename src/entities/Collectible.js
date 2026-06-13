import { TILE_SIZE, COLORS } from '../utils/constants.js';
import { Entity } from './Entity.js';

export class Collectible extends Entity {
    constructor(x, y, type) {
        super(x, y, 0, 0);
        this.type = type; // 'P', 'C', 'FireFlower', 'IceFlower'
        this.collected = false; this.timer = 0;
    }
    update(dt, _ctx) { this.timer += dt * 5; }
    draw(ctx, camera) {
        if (this.collected) return;
        const sx = this.x - camera.x + TILE_SIZE / 2;
        const sy = this.y - camera.y + TILE_SIZE / 2 + Math.sin(this.timer) * 3;

        if (this.type === 'P') { // Double Jump Orb
            ctx.fillStyle = COLORS.powerup;
            ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'white'; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
        } else if (this.type === 'FireFlower') {
            // Flame bud
            ctx.fillStyle = COLORS.projectileFire;
            ctx.beginPath();
            ctx.moveTo(sx, sy - 12);
            ctx.quadraticCurveTo(sx + 10, sy - 2, sx, sy + 12);
            ctx.quadraticCurveTo(sx - 10, sy - 2, sx, sy - 12);
            ctx.fill();
            // Stem
            ctx.strokeStyle = '#2E7D32';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx, sy + 12);
            ctx.lineTo(sx, sy + 18);
            ctx.stroke();
        } else if (this.type === 'IceFlower') {
            ctx.fillStyle = COLORS.projectileIce;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(Math.PI / 4);
            ctx.beginPath();
            ctx.rect(-10, -10, 20, 20);
            ctx.fill();
            ctx.restore();
            // Stem
            ctx.strokeStyle = '#1B5E20';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx, sy + 12);
            ctx.lineTo(sx, sy + 18);
            ctx.stroke();
        } else { // Coin
            ctx.fillStyle = COLORS.coin;
            // Spin effect
            const width = 12 * Math.abs(Math.cos(this.timer * 0.5));
            ctx.beginPath(); ctx.ellipse(sx, sy, width, 14, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 2; ctx.stroke();
        }
    }
}
