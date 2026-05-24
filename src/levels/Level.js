import { TILE_SIZE, TILE_MAP, COLORS, VISUAL_THEMES } from '../utils/constants.js';
import { Enemy } from '../entities/Enemy.js';
import { FlyingEnemy } from '../entities/FlyingEnemy.js';
import { ShootingEnemy } from '../entities/ShootingEnemy.js';
import { Collectible } from '../entities/Collectible.js';
import { Boss } from '../entities/Boss.js';
import { Checkpoint } from '../entities/Checkpoint.js';

export class Level {
    constructor(levelConfig) {
        this.name = levelConfig.name;
        this.bossType = levelConfig.bossType || 'crusher';
        this.themeKey = this.themeKeyForBoss(this.bossType);
        this.theme = VISUAL_THEMES[this.themeKey];

        // Normalize grid width
        const rowsRaw = levelConfig.data;
        this.rows = rowsRaw.length;

        // Validation: rows must be strings and ideally same length
        const rowLengths = rowsRaw.map(r => r.length);
        const maxRowLen = Math.max(...rowLengths);
        const minRowLen = Math.min(...rowLengths);
        if (maxRowLen !== minRowLen) {
            console.warn(`[Level ${this.name}] Inconsistent row lengths (min=${minRowLen}, max=${maxRowLen}). Padding shorter rows to max.`);
        }

        // Calculate max length based on TRIMMED ENDS to avoid huge empty spaces
        let maxContentIndex = 0;
        rowsRaw.forEach(row => {
            for (let i = row.length - 1; i >= 0; i--) {
                if (row[i] !== ' ') {
                    if (i > maxContentIndex) maxContentIndex = i;
                    break;
                }
            }
        });
        const maxCols = maxContentIndex + 2; // +2 padding
        this.cols = maxCols;

        // Validation: warn about unknown characters
        const unknownChars = new Set();
        this.grid = rowsRaw.map(rowStr => {
            // Pad or Trim to exactly maxCols
            let padded = rowStr.padEnd(maxCols, ' ');
            if (padded.length > maxCols) padded = padded.substring(0, maxCols);
            return padded.split('').map(char => {
                if (TILE_MAP[char] === undefined && char !== ' ') {
                    unknownChars.add(char);
                    return 0;
                }
                return TILE_MAP[char] ?? 0;
            });
        });
        if (unknownChars.size > 0) {
            console.warn(`[Level ${this.name}] Unknown tile characters ignored: ${[...unknownChars].join(', ')}`);
        }

        this.width = this.cols * TILE_SIZE;
        this.height = this.rows * TILE_SIZE;
        this.enemies = [];
        this.flyingEnemies = [];
        this.shootingEnemies = [];
        this.collectibles = [];
        this.boss = null; // Will be set if boss tile is found
        this.checkpoints = []; // Array of checkpoints
        this.parseEntities();

        if (this.startX === undefined) {
            console.warn(`[Level ${this.name}] No start (S) tile found. Using (40, 40).`);
            this.startX = TILE_SIZE;
            this.startY = TILE_SIZE;
        }
        if (this.goalX === undefined) {
            console.warn(`[Level ${this.name}] No goal (G) tile found. Level is unwinnable without one.`);
            this.goalX = this.width - TILE_SIZE;
            this.goalY = TILE_SIZE;
        }
    }
    themeKeyForBoss(bossType) {
        if (bossType === 'mecha') return 'speed';
        if (bossType === 'gravity') return 'kaizo';
        if (bossType === 'skyline') return 'neon';
        return 'hill';
    }
    parseEntities() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const cell = this.grid[r][c];
                if (cell === 2) { this.startX = c * TILE_SIZE + TILE_SIZE / 2; this.startY = r * TILE_SIZE + TILE_SIZE / 2; this.grid[r][c] = 0; }
                else if (cell === 3) { this.goalX = c * TILE_SIZE + TILE_SIZE / 2; this.goalY = r * TILE_SIZE + TILE_SIZE / 2; this.grid[r][c] = 0; }
                else if (cell === 9) { this.enemies.push(new Enemy(c * TILE_SIZE, r * TILE_SIZE)); this.grid[r][c] = 0; }
                else if (cell === 21) { this.flyingEnemies.push(new FlyingEnemy(c * TILE_SIZE, r * TILE_SIZE)); this.grid[r][c] = 0; }
                else if (cell === 22) { this.shootingEnemies.push(new ShootingEnemy(c * TILE_SIZE, r * TILE_SIZE)); this.grid[r][c] = 0; }
                else if (cell === 8) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'P')); this.grid[r][c] = 0; }
                else if (cell === 16) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'C')); this.grid[r][c] = 0; }
                else if (cell === 17) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'FireFlower')); this.grid[r][c] = 0; }
                else if (cell === 18) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'IceFlower')); this.grid[r][c] = 0; }
                else if (cell === 19) { this.boss = new Boss(c * TILE_SIZE, r * TILE_SIZE, this.bossType); this.grid[r][c] = 0; }
                else if (cell === 20) { this.checkpoints.push(new Checkpoint(c * TILE_SIZE, r * TILE_SIZE)); this.grid[r][c] = 0; }
            }
        }
    }
    getTileAt(x, y) {
        const col = Math.floor(x / TILE_SIZE); const row = Math.floor(y / TILE_SIZE);
        if (col < 0 || col >= this.cols) return { type: 1, x: col * TILE_SIZE, y: row * TILE_SIZE };
        if (row < 0) return null;
        if (row >= this.rows) return { type: 4 };
        return { type: this.grid[row][col], x: col * TILE_SIZE, y: row * TILE_SIZE };
    }
    update(dt, player, particles, camera) {
        const MARGIN = 200; // Pixels outside viewport to keep active
        const cullingOn = !!camera;
        const viewLeft = cullingOn ? camera.x - MARGIN : 0;
        const viewRight = cullingOn ? camera.x + camera.width + MARGIN : Infinity;
        const viewTop = cullingOn ? camera.y - MARGIN : 0;
        const viewBottom = cullingOn ? camera.y + camera.height + MARGIN : Infinity;

        const inView = (e) => !cullingOn ||
            (e.x + (e.width || 40) >= viewLeft && e.x <= viewRight &&
             e.y + (e.height || 40) >= viewTop && e.y <= viewBottom);

        this.enemies.forEach(e => { if (inView(e) || e.isDead) e.update(dt, this); });
        this.flyingEnemies.forEach(e => { if (inView(e) || e.isDead) e.update(dt, this); });
        // Shooting enemies need a wider view so their shots can still travel on-screen
        this.shootingEnemies.forEach(e => { if (inView(e) || e.projectiles.length > 0 || e.isDead) e.update(dt, this, player, particles); });
        this.collectibles.forEach(c => c.update(dt));
        this.checkpoints.forEach(c => c.update(dt));
        if (this.boss) this.boss.update(dt, this, player, particles);
    }

    draw(ctx, camera) {
        const theme = this.theme;
        const startCol = Math.floor(camera.x / TILE_SIZE);
        const endCol = startCol + Math.ceil(camera.width / TILE_SIZE) + 1;
        const startRow = Math.floor(camera.y / TILE_SIZE);
        const endRow = startRow + Math.ceil(camera.height / TILE_SIZE) + 1;

        for (let r = startRow; r < endRow; r++) {
            for (let c = startCol; c < endCol; c++) {
                if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
                const type = this.grid[r][c];
                const x = c * TILE_SIZE - camera.x; const y = r * TILE_SIZE - camera.y;

                if (type === 1) { // Ground with style
                    ctx.fillStyle = theme.tileBody;
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = theme.tileBodyDark;
                    ctx.fillRect(x, y + TILE_SIZE - 8, TILE_SIZE, 8);
                    ctx.globalAlpha = 0.22;
                    ctx.fillStyle = theme.tileTopDark;
                    ctx.fillRect(x + 4, y + 18, TILE_SIZE - 8, 4);
                    ctx.globalAlpha = 1;
                    // Draw Grass Top if block above is empty
                    if (r > 0 && this.grid[r - 1][c] !== 1) {
                        ctx.fillStyle = theme.tileTop;
                        ctx.fillRect(x, y, TILE_SIZE, 8);
                        ctx.fillStyle = theme.tileTopDark;
                        ctx.fillRect(x, y + 8, TILE_SIZE, 2);
                        if (this.themeKey === 'speed' || this.themeKey === 'neon') {
                            ctx.fillStyle = theme.accent;
                            ctx.fillRect(x + 8, y + 2, 24, 2);
                        }
                    }
                } else if (type === 4) { // Hazard
                    this.drawHazard(ctx, x, y, theme);
                } else if (type === 13) { // Spring
                    ctx.fillStyle = theme.tileBodyDark; ctx.fillRect(x + 5, y + 27, 30, 11);
                    ctx.fillStyle = COLORS.spring; ctx.fillRect(x + 7, y + 12, 26, 11);
                    ctx.strokeStyle = theme.accent; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(x + 12, y + 27); ctx.lineTo(x + 18, y + 22); ctx.lineTo(x + 24, y + 27); ctx.lineTo(x + 30, y + 22); ctx.stroke();
                } else if (type === 14) { // Boost Right
                    this.drawBoost(ctx, x, y, theme, 1);
                } else if (type === 15) { // Boost Left
                    this.drawBoost(ctx, x, y, theme, -1);
                } else if (type === 10) { // Platform (Semisolid)
                    ctx.fillStyle = theme.platform;
                    ctx.fillRect(x, y, TILE_SIZE, 12);
                    ctx.fillStyle = theme.platformDark;
                    ctx.fillRect(x, y + 12, TILE_SIZE, 4);
                    ctx.fillStyle = theme.accent;
                    ctx.fillRect(x + 3, y + 2, TILE_SIZE - 6, 2);
                }
            }
        }

        // Goal - only show if boss is defeated (or no boss)
        const bossDefeated = !this.boss || this.boss.state === 'DEAD';
        if (bossDefeated) {
            const gx = this.goalX - camera.x; const gy = this.goalY - camera.y;
            ctx.fillStyle = COLORS.goal;
            const pulse = Math.sin(Date.now() / 150) * 8;
            ctx.beginPath();
            // Star shape approximation
            for (let i = 0; i < 5; i++) {
                ctx.lineTo(Math.cos((18 + i * 72) / 180 * Math.PI) * (20 + pulse) + gx,
                    -Math.sin((18 + i * 72) / 180 * Math.PI) * (20 + pulse) + gy);
                ctx.lineTo(Math.cos((54 + i * 72) / 180 * Math.PI) * 10 + gx,
                    -Math.sin((54 + i * 72) / 180 * Math.PI) * 10 + gy);
            }
            ctx.closePath();
            ctx.fill();
        }

        this.enemies.forEach(e => e.draw(ctx, camera, this.theme));
        this.flyingEnemies.forEach(e => e.draw(ctx, camera, this.theme));
        this.shootingEnemies.forEach(e => e.draw(ctx, camera, this.theme));
        this.collectibles.forEach(c => c.draw(ctx, camera));
        this.checkpoints.forEach(c => c.draw(ctx, camera, this.theme));
        if (this.boss) this.boss.draw(ctx, camera);
    }

    drawHazard(ctx, x, y, theme) {
        ctx.fillStyle = theme.hazardDark;
        ctx.fillRect(x + 3, y + TILE_SIZE - 7, TILE_SIZE - 6, 5);
        ctx.fillStyle = theme.hazard;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + TILE_SIZE - 5);
        ctx.lineTo(x + TILE_SIZE / 2, y + 4);
        ctx.lineTo(x + TILE_SIZE - 4, y + TILE_SIZE - 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = theme.accent;
        ctx.beginPath();
        ctx.moveTo(x + TILE_SIZE / 2, y + 12);
        ctx.lineTo(x + TILE_SIZE / 2 + 5, y + TILE_SIZE - 9);
        ctx.lineTo(x + TILE_SIZE / 2 - 3, y + TILE_SIZE - 9);
        ctx.closePath();
        ctx.fill();
    }

    drawBoost(ctx, x, y, theme, direction) {
        ctx.fillStyle = theme.tileBodyDark;
        ctx.fillRect(x, y + 30, TILE_SIZE, 10);
        ctx.fillStyle = theme.accent;
        const left = direction > 0 ? x + 9 : x + 31;
        const point = direction > 0 ? x + 31 : x + 9;
        ctx.beginPath();
        ctx.moveTo(left, y + 23);
        ctx.lineTo(point, y + 35);
        ctx.lineTo(left, y + 47);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.4;
        ctx.fillRect(x + 4, y + 33, TILE_SIZE - 8, 3);
        ctx.globalAlpha = 1;
    }
}
