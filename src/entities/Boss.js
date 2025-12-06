import { TILE_SIZE, COLORS, GRAVITY, TERMINAL_VELOCITY } from '../utils/constants.js';

export class Boss {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 80;
        this.height = 80;
        this.health = 3;
        this.maxHealth = 3;

        // Physics
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;

        // States: IDLE, ATTACKING, DEAD
        this.state = 'IDLE';
        this.attackCooldown = 0;
        this.deathTimer = 0;

        // Visual
        this.color = '#8B0000'; // Dark red
        this.flashTimer = 0;
    }

    update(dt, level, player, particles) {
        if (this.state === 'DEAD') {
            this.deathTimer += dt;
            if (this.deathTimer > 2) return; // Stay dead
        }

        // Flash effect when damaged
        this.flashTimer = Math.max(0, this.flashTimer - dt);

        // Attack cooldown
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);

        // Simple AI based on state
        if (this.state === 'IDLE') {
            // Look at player and prepare attack
            const dx = player.x - this.x;
            if (Math.abs(dx) < 200 && this.attackCooldown <= 0) {
                this.state = 'ATTACKING';
                // Jump attack
                this.vy = -600; // High jump
                this.onGround = false;
            }
        } else if (this.state === 'ATTACKING') {
            // Apply gravity during jump
            this.vy += GRAVITY * dt;
            this.vy = Math.min(this.vy, TERMINAL_VELOCITY);

            // Check if landed
            if (this.onGround && Math.abs(this.vy) < 10) {
                this.state = 'IDLE';
                this.attackCooldown = 4; // 4 second cooldown

                // Create landing effect
                if (particles) {
                    particles.emit(this.x + this.width / 2, this.y + this.height, 'explosion', 8);
                }
            }
        }

        // Physics update
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Ground collision using tilemap
        this.onGround = false;

        // Check tiles below boss (check both left and right feet)
        const leftFootX = this.x + 10;
        const rightFootX = this.x + this.width - 10;
        const feetY = this.y + this.height + 1;

        const leftTile = level.getTileAt(leftFootX, feetY);
        const rightTile = level.getTileAt(rightFootX, feetY);

        if ((leftTile && leftTile.type === 1) || (rightTile && rightTile.type === 1)) {
            // Snap to top of tile
            const tileY = leftTile && leftTile.type === 1 ? leftTile.y : rightTile.y;
            this.y = tileY - this.height;
            this.vy = 0;
            this.onGround = true;
        }

        // Fallback: don't fall below level height
        const maxY = level.height - this.height;
        if (this.y > maxY) {
            this.y = maxY;
            this.vy = 0;
            this.onGround = true;
        }

        // Keep boss in bounds - clamp to arena area
        const arenaStart = Math.max(0, level.width - 400);
        this.x = Math.max(arenaStart, Math.min(this.x, level.width - this.width - 20));
    }

    takeDamage(amount, particles) {
        if (this.state === 'DEAD') return false;

        this.health -= amount;
        this.flashTimer = 0.2; // Flash for 0.2 seconds

        if (particles) {
            particles.emit(this.x + this.width / 2, this.y + this.height / 2, 'enemy_death', 10);
        }

        if (this.health <= 0) {
            this.state = 'DEAD';
            return true; // Boss defeated
        }

        return false;
    }

    draw(ctx, camera) {
        if (this.state === 'DEAD' && this.deathTimer > 1) return;

        const sx = this.x - camera.x;
        const sy = this.y - camera.y;

        // Flash effect when damaged
        const flash = this.flashTimer > 0 && Math.sin(this.flashTimer * 50) > 0;

        // Main body
        ctx.fillStyle = flash ? 'white' : this.color;
        ctx.fillRect(sx, sy, this.width, this.height);

        // Details
        if (!flash) {
            // Eyes
            ctx.fillStyle = 'yellow';
            ctx.beginPath();
            ctx.arc(sx + 20, sy + 25, 5, 0, Math.PI * 2);
            ctx.arc(sx + 60, sy + 25, 5, 0, Math.PI * 2);
            ctx.fill();

            // Pupils
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(sx + 20, sy + 25, 2, 0, Math.PI * 2);
            ctx.arc(sx + 60, sy + 25, 2, 0, Math.PI * 2);
            ctx.fill();

            // Mouth (angry)
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx + 40, sy + 50, 15, 0, Math.PI);
            ctx.stroke();
        }

        // Health indicator above boss
        if (this.health > 0) {
            const barWidth = 60;
            const barHeight = 8;
            const barX = sx + (this.width - barWidth) / 2;
            const barY = sy - 15;

            // Background
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

            // Health bar
            const healthPercent = this.health / this.maxHealth;
            ctx.fillStyle = healthPercent > 0.5 ? '#00FF00' : healthPercent > 0.25 ? '#FFFF00' : '#FF0000';
            ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

            // Border
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1;
            ctx.strokeRect(barX, barY, barWidth, barHeight);
        }
    }
}