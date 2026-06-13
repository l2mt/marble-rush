import { MAX_LIVES } from '../entities/Player.js';
import { UI_COLORS } from '../utils/constants.js';

export class Hud {
    constructor(width, height) {
        this.width = width;
        this.height = height;
    }

    drawGameplayHud(ctx, level, player, lifeGainedFlash = 0, now = performance.now()) {
        this.drawLevelName(ctx, level.name);
        this.drawLives(ctx, player ? player.lives : 0, 20, 45);
        this.drawBossBar(ctx, level.boss);
        this.drawLifeFlash(ctx, lifeGainedFlash, now);
    }

    drawLevelName(ctx, levelName) {
        ctx.fillStyle = UI_COLORS.white;
        ctx.font = 'bold 18px Segoe UI';
        ctx.strokeStyle = UI_COLORS.black;
        ctx.lineWidth = 3;
        ctx.strokeText(levelName, 20, 30);
        ctx.fillText(levelName, 20, 30);
    }

    drawLives(ctx, lives, x, y) {
        const heartSize = 16;
        const spacing = 6;
        for (let i = 0; i < MAX_LIVES; i++) {
            const hx = x + i * (heartSize + spacing);
            this.drawHeart(ctx, hx, y, heartSize, i < lives);
        }
    }

    drawHeart(ctx, x, y, size, filled) {
        ctx.save();
        const fill = filled ? UI_COLORS.heart : UI_COLORS.emptyHeart;
        const stroke = filled ? UI_COLORS.heartStroke : UI_COLORS.emptyHeartStroke;
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;

        const cx = x + size / 2;
        const topY = y + size * 0.25;
        ctx.beginPath();
        ctx.moveTo(cx, y + size);
        ctx.bezierCurveTo(x - size * 0.1, y + size * 0.6, x, y, cx, topY);
        ctx.bezierCurveTo(x + size, y, x + size * 1.1, y + size * 0.6, cx, y + size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (filled) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.arc(x + size * 0.32, y + size * 0.4, size * 0.1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawBossBar(ctx, boss) {
        if (!boss || boss.health <= 0) return;

        const barWidth = 200;
        const barHeight = 20;
        const barX = this.width - barWidth - 20;
        const barY = 20;

        ctx.fillStyle = UI_COLORS.hudShadow;
        ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

        const healthPercent = boss.health / boss.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? UI_COLORS.success : healthPercent > 0.25 ? UI_COLORS.warning : UI_COLORS.danger;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        ctx.strokeStyle = UI_COLORS.white;
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = UI_COLORS.white;
        ctx.font = 'bold 14px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText(boss.name || 'BOSS', barX + barWidth / 2, barY - 5);
        ctx.fillText(`${boss.health}/${boss.maxHealth}`, barX + barWidth / 2, barY + barHeight + 15);
        ctx.textAlign = 'left';
    }

    drawLifeFlash(ctx, startTime, now = performance.now()) {
        if (!startTime) return;
        const elapsed = now - startTime;
        if (elapsed >= 2000) return;

        const alpha = 1 - elapsed / 2000;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = UI_COLORS.lifeFlash;
        ctx.strokeStyle = UI_COLORS.black;
        ctx.lineWidth = 3;
        ctx.font = 'bold 28px Segoe UI';
        ctx.textAlign = 'center';
        ctx.strokeText('+1 LIFE!', this.width / 2, 80);
        ctx.fillText('+1 LIFE!', this.width / 2, 80);
        ctx.textAlign = 'left';
        ctx.restore();
    }
}
