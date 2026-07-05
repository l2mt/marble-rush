import { UI_COLORS } from '../utils/constants.js';

export class Overlays {
    constructor(width, height) {
        this.width = width;
        this.height = height;
    }

    drawPause(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = UI_COLORS.white;
        ctx.font = 'bold 48px Segoe UI';
        ctx.textAlign = 'center';
        ctx.strokeStyle = UI_COLORS.black;
        ctx.lineWidth = 4;
        ctx.strokeText('PAUSED', this.width / 2, this.height / 2);
        ctx.fillText('PAUSED', this.width / 2, this.height / 2);

        ctx.font = '18px Segoe UI';
        ctx.fillText('Press P to resume · M for Main Menu', this.width / 2, this.height / 2 + 40);
        ctx.textAlign = 'left';
    }

    drawGameOver(ctx, player, level) {
        ctx.fillStyle = 'rgba(30, 0, 0, 0.75)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.textAlign = 'center';
        ctx.fillStyle = UI_COLORS.gameOver;
        ctx.strokeStyle = UI_COLORS.black;
        ctx.lineWidth = 5;
        ctx.font = 'bold 64px Segoe UI';
        ctx.strokeText('GAME OVER', this.width / 2, this.height / 2 - 30);
        ctx.fillText('GAME OVER', this.width / 2, this.height / 2 - 30);

        ctx.fillStyle = UI_COLORS.white;
        ctx.font = 'bold 22px Segoe UI';
        ctx.fillText(`Score: ${player.score}`, this.width / 2, this.height / 2 + 20);
        ctx.font = '18px Segoe UI';
        ctx.fillText(`Reached: ${level.name}`, this.width / 2, this.height / 2 + 50);
        ctx.fillText('Press M or click to return to Main Menu', this.width / 2, this.height / 2 + 100);
        ctx.textAlign = 'left';
    }

    drawWin(ctx, player, time) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.textAlign = 'center';
        ctx.fillStyle = UI_COLORS.win;
        ctx.strokeStyle = UI_COLORS.black;
        ctx.lineWidth = 5;
        ctx.font = 'bold 56px Segoe UI';
        ctx.strokeText('YOU WIN!', this.width / 2, this.height / 2 - 40);
        ctx.fillText('YOU WIN!', this.width / 2, this.height / 2 - 40);

        ctx.fillStyle = UI_COLORS.white;
        ctx.font = 'bold 22px Segoe UI';
        ctx.fillText(`Final score: ${player.score}`, this.width / 2, this.height / 2 + 10);
        ctx.font = '18px Segoe UI';
        ctx.fillText(`Time: ${time.toFixed(2)}s`, this.width / 2, this.height / 2 + 40);
        ctx.fillText('Thanks for playing Chiris Rush.', this.width / 2, this.height / 2 + 80);
        ctx.fillText('Press M or click to return to Main Menu', this.width / 2, this.height / 2 + 110);
        ctx.textAlign = 'left';
    }
}
