import { TILE_SIZE, TILE_MAP, COLORS } from '../utils/constants.js';
import { Enemy } from '../entities/Enemy.js';
import { Collectible } from '../entities/Collectible.js';

export class Level {
    constructor(levelConfig) {
        this.name = levelConfig.name;

        // Normalize grid width
        const rowsRaw = levelConfig.data;
        this.rows = rowsRaw.length;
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

        this.grid = rowsRaw.map(rowStr => {
            // Pad or Trim to exactly maxCols
            let padded = rowStr.padEnd(maxCols, ' ');
            if (padded.length > maxCols) padded = padded.substring(0, maxCols);
            return padded.split('').map(char => TILE_MAP[char] || 0);
        });

        this.width = this.cols * TILE_SIZE;
        this.height = this.rows * TILE_SIZE;
        this.enemies = []; this.collectibles = [];
        this.parseEntities();
    }
    parseEntities() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const cell = this.grid[r][c];
                if (cell === 2) { this.startX = c * TILE_SIZE + TILE_SIZE / 2; this.startY = r * TILE_SIZE + TILE_SIZE / 2; this.grid[r][c] = 0; }
                else if (cell === 3) { this.goalX = c * TILE_SIZE + TILE_SIZE / 2; this.goalY = r * TILE_SIZE + TILE_SIZE / 2; this.grid[r][c] = 0; }
                else if (cell === 9) { this.enemies.push(new Enemy(c * TILE_SIZE, r * TILE_SIZE)); this.grid[r][c] = 0; }
                else if (cell === 8) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'P')); this.grid[r][c] = 0; }
                else if (cell === 16) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'C')); this.grid[r][c] = 0; }
                else if (cell === 17) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'FireFlower')); this.grid[r][c] = 0; }
                else if (cell === 18) { this.collectibles.push(new Collectible(c * TILE_SIZE, r * TILE_SIZE, 'IceFlower')); this.grid[r][c] = 0; }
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
    update(dt) { this.enemies.forEach(e => e.update(dt, this)); this.collectibles.forEach(c => c.update(dt)); }

    draw(ctx, camera) {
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
                    ctx.fillStyle = COLORS.groundDark;
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                    // Draw Grass Top if block above is empty
                    if (r > 0 && this.grid[r - 1][c] !== 1) {
                        ctx.fillStyle = COLORS.groundLight;
                        ctx.fillRect(x, y, TILE_SIZE, 8);
                        ctx.fillStyle = '#558B2F'; // Shadow
                        ctx.fillRect(x, y + 8, TILE_SIZE, 2);
                    }
                } else if (type === 4) { // Hazard
                    ctx.fillStyle = COLORS.danger;
                    ctx.beginPath(); ctx.moveTo(x, y + TILE_SIZE); ctx.lineTo(x + TILE_SIZE / 2, y + 5); ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE); ctx.fill();
                } else if (type === 13) { // Spring
                    ctx.fillStyle = '#888'; ctx.fillRect(x + 5, y + 25, 30, 15); // Base
                    ctx.fillStyle = COLORS.spring; ctx.fillRect(x + 5, y + 10, 30, 15); // Top
                } else if (type === 14) { // Boost Right
                    ctx.fillStyle = '#333'; ctx.fillRect(x, y + 30, TILE_SIZE, 10);
                    ctx.fillStyle = COLORS.boost;
                    ctx.beginPath(); ctx.moveTo(x + 10, y + 25); ctx.lineTo(x + 30, y + 35); ctx.lineTo(x + 10, y + 45); ctx.fill();
                } else if (type === 10) { // Platform (Semisolid)
                    ctx.fillStyle = '#8D6E63'; // Wood color
                    ctx.fillRect(x, y, TILE_SIZE, 12);
                    ctx.fillStyle = '#6D4C41'; // Darker bottom
                    ctx.fillRect(x, y + 12, TILE_SIZE, 4);
                }
            }
        }

        // Goal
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

        this.enemies.forEach(e => e.draw(ctx, camera));
        this.collectibles.forEach(c => c.draw(ctx, camera));
    }
}
