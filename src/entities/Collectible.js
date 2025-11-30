import { TILE_SIZE, COLORS } from '../utils/constants.js';

export class Collectible {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; // 'P' or 'C' (Coin)
        this.collected = false; this.timer = 0;
    }
    update(dt) { this.timer += dt * 5; }
    draw(ctx, camera) {
        if (this.collected) return;
        const sx = this.x - camera.x + TILE_SIZE / 2;
        const sy = this.y - camera.y + TILE_SIZE / 2 + Math.sin(this.timer) * 3;

        if (this.type === 'P') { // Double Jump Orb
            ctx.fillStyle = COLORS.powerup;
            ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'white'; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
        } else { // Coin
            ctx.fillStyle = COLORS.coin;
            // Spin effect
            const width = 12 * Math.abs(Math.cos(this.timer * 0.5));
            ctx.beginPath(); ctx.ellipse(sx, sy, width, 14, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 2; ctx.stroke();
        }
    }
}
