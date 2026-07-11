import { SKINS, COLORS, UI_COLORS } from '../utils/constants.js';
import { drawSprite } from '../utils/spriteAssets.js';

function stripLevelPrefix(name) {
    return String(name || '').replace(/^\s*\d+\.\s*/, '');
}

export class Menu {
    constructor(width, height, onStart, storage) {
        this.width = width; this.height = height; this.onStart = onStart;
        this.storage = storage;
        this.options = [
            { x: width / 2 - 210, y: height / 2 + 50, r: 40, skin: SKINS.RED, color: COLORS.danger },
            { x: width / 2 - 70, y: height / 2 + 50, r: 40, skin: SKINS.BLUE, color: COLORS.boost },
            { x: width / 2 + 70, y: height / 2 + 50, r: 40, skin: SKINS.GOLD, color: COLORS.coin },
            { x: width / 2 + 210, y: height / 2 + 50, r: 44, skin: SKINS.CHIRIS, color: COLORS.boost }
        ];
        this.selectedOption = 1;

        this.handleClick = this.handleClick.bind(this);
    }

    handleClick(e) {
        // Game routes clicks via checkClick(mx, my)
    }

    checkClick(mx, my) {
        for (let i = 0; i < this.options.length; i++) {
            const opt = this.options[i];
            const dx = mx - opt.x; const dy = my - opt.y;
            if (dx * dx + dy * dy < opt.r * opt.r) {
                this.selectedOption = i;
                this.startSelected();
                return true;
            }
        }
        return false;
    }

    moveSelection(offset) {
        const optionCount = this.options.length;
        this.selectedOption = (this.selectedOption + offset + optionCount) % optionCount;
    }

    startSelected() {
        const option = this.options[this.selectedOption];
        if (option) this.onStart(option.skin);
    }

    draw(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = 'white'; ctx.font = 'bold 48px Segoe UI'; ctx.textAlign = 'center';
        ctx.fillText("CHIRIS RUSH", this.width / 2, 110);
        ctx.font = '24px Segoe UI';
        ctx.fillText("Select your Character", this.width / 2, 160);

        this.options.forEach((opt, index) => {
            ctx.beginPath(); ctx.arc(opt.x, opt.y, opt.r, 0, Math.PI * 2);
            ctx.fillStyle = opt.color; ctx.fill();
            ctx.lineWidth = index === this.selectedOption ? 7 : 4;
            ctx.strokeStyle = UI_COLORS.white;
            ctx.stroke();

            const previewKey = opt.skin.sprite?.previewSpriteKey;
            if (previewKey) {
                const size = opt.r * 2.05;
                const drawn = drawSprite(ctx, previewKey, opt.x - size / 2, opt.y - size / 2, size, size);
                if (!drawn) {
                    ctx.fillStyle = opt.skin.stops[0].c;
                    ctx.beginPath(); ctx.arc(opt.x, opt.y, opt.r * 0.55, 0, Math.PI * 2); ctx.fill();
                }
            }

            ctx.fillStyle = UI_COLORS.white; ctx.font = 'bold 16px Segoe UI';
            ctx.fillText(opt.skin.name, opt.x, opt.y + 60);
        });

        // High Scores panel — anchored top-left, above the marble row
        const scores = this.storage ? this.storage.getHighScores() : [];
        ctx.textAlign = 'left';
        ctx.fillStyle = 'white'; ctx.font = 'bold 16px Segoe UI';
        ctx.fillText('High Scores', 20, 200);
        ctx.font = '13px Segoe UI'; ctx.fillStyle = '#ddd';
        if (scores.length === 0) {
            ctx.fillText('No scores yet — reach the goal to record one.', 20, 222);
        } else {
            scores.forEach((s, i) => {
                const level = stripLevelPrefix(s.level);
                const who = s.name ? `${s.name} — ` : '';
                const line = `${i + 1}. ${who}${level}: ${s.score}`;
                ctx.fillText(line, 20, 222 + i * 18);
            });
        }

        ctx.textAlign = 'center';
        ctx.font = '14px Segoe UI'; ctx.fillStyle = '#ccc';
        ctx.fillText("Move: WASD / Arrows  ·  Jump: W / Space  ·  Shoot: F", this.width / 2, this.height - 70);
        ctx.fillText("Menu: ← / → select  ·  Enter / Space / F start  ·  Pause: P / Esc", this.width / 2, this.height - 50);
        ctx.fillText("Double Jump available with Powerup!", this.width / 2, this.height - 30);
    }
}
