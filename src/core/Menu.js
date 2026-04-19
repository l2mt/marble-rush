import { SKINS, COLORS } from '../utils/constants.js';

export class Menu {
    constructor(width, height, onStart, storage) {
        this.width = width; this.height = height; this.onStart = onStart;
        this.storage = storage;
        this.options = [
            { x: width / 2 - 150, y: height / 2 + 50, r: 40, skin: SKINS.RED, color: COLORS.danger },
            { x: width / 2, y: height / 2 + 50, r: 40, skin: SKINS.BLUE, color: COLORS.boost },
            { x: width / 2 + 150, y: height / 2 + 50, r: 40, skin: SKINS.GOLD, color: COLORS.coin }
        ];

        // Bind click event
        this.handleClick = this.handleClick.bind(this);
        // window.addEventListener('mousedown', this.handleClick); // Removed as Game handles it
    }

    handleClick(e) {
        // We need to check game state in Game class, but here we just check if click hits
        // Ideally Game handles input routing, but for now we keep this simple logic here
        // or we pass the event from Game.
        // For this refactor, let's rely on the fact that this listener is active.
        // BUT, to avoid issues, we should probably let Game call this.
        // However, the original code had window.onmousedown inside Menu or Game?
        // Original: window.onmousedown = (e) => this.menu.handleClick(e); inside Game constructor.
        // So I will REMOVE the listener here and let Game call it.
    }

    // Modified to take x,y from Game to avoid canvas scaling issues logic duplication
    checkClick(mx, my) {
        for (let opt of this.options) {
            const dx = mx - opt.x; const dy = my - opt.y;
            if (dx * dx + dy * dy < opt.r * opt.r) { this.onStart(opt.skin); return true; }
        }
        return false;
    }

    draw(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = 'white'; ctx.font = 'bold 48px Segoe UI'; ctx.textAlign = 'center';
        ctx.fillText("MARBLE RUSH", this.width / 2, 150);
        ctx.font = '24px Segoe UI';
        ctx.fillText("Select your Marble", this.width / 2, 220);

        this.options.forEach(opt => {
            ctx.beginPath(); ctx.arc(opt.x, opt.y, opt.r, 0, Math.PI * 2);
            ctx.fillStyle = opt.color; ctx.fill();
            ctx.lineWidth = 4; ctx.strokeStyle = 'white'; ctx.stroke();

            ctx.fillStyle = 'white'; ctx.font = 'bold 16px Segoe UI';
            ctx.fillText(opt.skin.name, opt.x, opt.y + 60);
        });

        // High Scores panel
        const scores = this.storage ? this.storage.getHighScores() : [];
        ctx.textAlign = 'left';
        ctx.fillStyle = 'white'; ctx.font = 'bold 18px Segoe UI';
        ctx.fillText('High Scores', 40, 260);
        ctx.font = '16px Segoe UI'; ctx.fillStyle = '#ddd';
        if (scores.length === 0) {
            ctx.fillText('No scores yet. Reach the goal to record one.', 40, 285);
        } else {
            scores.forEach((s, i) => {
                const line = `${i + 1}. ${s.level}: ${s.score}`;
                ctx.fillText(line, 40, 285 + i * 22);
            });
        }

        ctx.textAlign = 'center';
        ctx.font = '14px Segoe UI'; ctx.fillStyle = '#ccc';
        ctx.fillText("Move: WASD / Arrows  ·  Jump: W / Space  ·  Shoot: F", this.width / 2, this.height - 70);
        ctx.fillText("Pause: P / Esc  ·  Main Menu: M  ·  Mute: N", this.width / 2, this.height - 50);
        ctx.fillText("Double Jump available with Powerup!", this.width / 2, this.height - 30);
    }
}
