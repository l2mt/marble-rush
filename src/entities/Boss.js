import { TILE_SIZE, COLORS, GRAVITY, TERMINAL_VELOCITY } from '../utils/constants.js';

const BOSS_CONFIGS = {
    crusher: {
        name: 'THE CRUSHER', width: 80, height: 80, health: 3,
        color: '#8B0000', behavior: 'jumping',
        jumpForce: 600, attackCooldown: 4, detectionRange: 200
    },
    mecha: {
        name: 'MECHA-MARBLE', width: 64, height: 64, health: 4,
        color: '#708090', behavior: 'dashing',
        dashSpeed: 520, attackCooldown: 2.5, detectionRange: 260
    },
    gravity: {
        name: 'GRAVITY LORD', width: 72, height: 72, health: 5,
        color: '#4B0082', behavior: 'floating',
        floatAmplitude: 40, diveSpeed: 550, attackCooldown: 3, detectionRange: 320
    }
};

export class Boss {
    constructor(x, y, type = 'crusher') {
        const cfg = BOSS_CONFIGS[type] || BOSS_CONFIGS.crusher;
        this.type = type;
        this.name = cfg.name;
        this.x = x;
        // Gravity Lord hovers a couple of tiles above its spawn point
        this.y = type === 'gravity' ? y - TILE_SIZE * 2 : y;
        this.baseY = this.y; // For floating behavior
        this.width = cfg.width;
        this.height = cfg.height;
        this.health = cfg.health;
        this.maxHealth = cfg.health;
        this.color = cfg.color;
        this.behavior = cfg.behavior;
        this.cfg = cfg;

        // Physics
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;

        // States: IDLE, ATTACKING, DEAD
        this.state = 'IDLE';
        this.attackCooldown = 0;
        this.deathTimer = 0;
        this.floatTime = 0; // For floating behavior
        this.dashDir = 1;   // For dashing behavior

        // Visual
        this.flashTimer = 0;
    }

    update(dt, level, player, particles) {
        if (this.state === 'DEAD') {
            this.deathTimer += dt;
            if (this.deathTimer > 2) return;
        }

        this.flashTimer = Math.max(0, this.flashTimer - dt);
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);

        if (this.behavior === 'jumping') this.updateJumping(dt, level, player, particles);
        else if (this.behavior === 'dashing') this.updateDashing(dt, level, player, particles);
        else if (this.behavior === 'floating') this.updateFloating(dt, level, player, particles);

        // Keep boss in bounds - clamp to arena area
        const arenaStart = Math.max(0, level.width - 400);
        this.x = Math.max(arenaStart, Math.min(this.x, level.width - this.width - 20));
    }

    applyGroundPhysics(dt, level) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.onGround = false;
        const leftFootX = this.x + 10;
        const rightFootX = this.x + this.width - 10;
        const feetY = this.y + this.height + 1;
        const leftTile = level.getTileAt(leftFootX, feetY);
        const rightTile = level.getTileAt(rightFootX, feetY);

        if ((leftTile && leftTile.type === 1) || (rightTile && rightTile.type === 1)) {
            const tileY = leftTile && leftTile.type === 1 ? leftTile.y : rightTile.y;
            this.y = tileY - this.height;
            this.vy = 0;
            this.onGround = true;
        }

        const maxY = level.height - this.height;
        if (this.y > maxY) {
            this.y = maxY;
            this.vy = 0;
            this.onGround = true;
        }
    }

    updateJumping(dt, level, player, particles) {
        if (this.state === 'IDLE') {
            const dx = player.x - this.x;
            if (Math.abs(dx) < this.cfg.detectionRange && this.attackCooldown <= 0) {
                this.state = 'ATTACKING';
                this.vy = -this.cfg.jumpForce;
                this.onGround = false;
            }
        } else if (this.state === 'ATTACKING') {
            this.vy += GRAVITY * dt;
            this.vy = Math.min(this.vy, TERMINAL_VELOCITY);

            if (this.onGround && Math.abs(this.vy) < 10) {
                this.state = 'IDLE';
                this.attackCooldown = this.cfg.attackCooldown;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height, 'explosion', 8);
            }
        }
        this.applyGroundPhysics(dt, level);
    }

    updateDashing(dt, level, player, particles) {
        if (this.state === 'IDLE') {
            // Patrol slowly
            this.vx *= Math.pow(0.85, dt * 60);
            const dx = player.x - (this.x + this.width / 2);
            if (Math.abs(dx) < this.cfg.detectionRange && this.attackCooldown <= 0) {
                this.state = 'ATTACKING';
                this.dashDir = Math.sign(dx) || 1;
                this.vx = this.dashDir * this.cfg.dashSpeed;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height / 2, 'boost', 6);
            }
        } else if (this.state === 'ATTACKING') {
            this.vy += GRAVITY * dt;
            this.vy = Math.min(this.vy, TERMINAL_VELOCITY);

            // End dash if wall hit or stopped
            const probeX = this.dashDir > 0 ? this.x + this.width + 2 : this.x - 2;
            const wall = level.getTileAt(probeX, this.y + this.height / 2);
            if ((wall && wall.type === 1) || Math.abs(this.vx) < 30) {
                this.state = 'IDLE';
                this.vx = 0;
                this.attackCooldown = this.cfg.attackCooldown;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height / 2, 'explosion', 6);
            } else {
                // Friction during dash
                this.vx *= Math.pow(0.92, dt * 60);
            }
        }
        this.applyGroundPhysics(dt, level);
    }

    updateFloating(dt, level, player, particles) {
        this.floatTime += dt;

        if (this.state === 'IDLE') {
            // Hover in place with sine-wave bob
            this.vx = 0;
            this.vy = 0;
            this.y = this.baseY + Math.sin(this.floatTime * 2) * this.cfg.floatAmplitude;

            // Slow horizontal tracking of player
            const dx = player.x - (this.x + this.width / 2);
            if (Math.abs(dx) > 20) {
                this.x += Math.sign(dx) * 90 * dt;
            }

            if (Math.abs(dx) < this.cfg.detectionRange && this.attackCooldown <= 0) {
                this.state = 'ATTACKING';
                this.vy = this.cfg.diveSpeed;
            }
        } else if (this.state === 'ATTACKING') {
            // Dive downward until ground, then bounce back up
            this.x += this.vx * dt;
            this.y += this.vy * dt;

            const feetY = this.y + this.height + 1;
            const midX = this.x + this.width / 2;
            const groundTile = level.getTileAt(midX, feetY);
            const maxY = level.height - this.height;

            if ((groundTile && groundTile.type === 1) || this.y >= maxY) {
                if (groundTile && groundTile.type === 1) this.y = groundTile.y - this.height;
                else this.y = maxY;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height, 'explosion', 10);
                this.state = 'RISING';
                this.vy = -this.cfg.diveSpeed * 0.8;
            }
        } else if (this.state === 'RISING') {
            this.y += this.vy * dt;
            if (this.y <= this.baseY) {
                this.y = this.baseY;
                this.state = 'IDLE';
                this.attackCooldown = this.cfg.attackCooldown;
                this.floatTime = 0;
            }
        }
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

        const flash = this.flashTimer > 0 && Math.floor(this.flashTimer * 20) % 2 === 0;
        const eyeYOffset = this.height * 0.3;
        const eyeLX = sx + this.width * 0.25;
        const eyeRX = sx + this.width * 0.75;

        if (this.type === 'gravity') {
            // Floating orb with halo
            ctx.strokeStyle = flash ? 'white' : 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height / 2, this.width / 2 + 6 + Math.sin(this.floatTime * 4) * 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = flash ? 'white' : this.color;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height / 2, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'mecha') {
            // Metallic body with bolts
            ctx.fillStyle = flash ? 'white' : this.color;
            ctx.fillRect(sx, sy, this.width, this.height);
            if (!flash) {
                ctx.fillStyle = '#444';
                ctx.fillRect(sx + 4, sy + 4, 4, 4);
                ctx.fillRect(sx + this.width - 8, sy + 4, 4, 4);
                ctx.fillRect(sx + 4, sy + this.height - 8, 4, 4);
                ctx.fillRect(sx + this.width - 8, sy + this.height - 8, 4, 4);
            }
        } else {
            // Default: Crusher
            ctx.fillStyle = flash ? 'white' : this.color;
            ctx.fillRect(sx, sy, this.width, this.height);
        }

        if (!flash) {
            const eyeColor = this.type === 'mecha' ? 'red' : this.type === 'gravity' ? 'white' : 'yellow';
            ctx.fillStyle = eyeColor;
            ctx.beginPath();
            ctx.arc(eyeLX, sy + eyeYOffset, 5, 0, Math.PI * 2);
            ctx.arc(eyeRX, sy + eyeYOffset, 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(eyeLX, sy + eyeYOffset, 2, 0, Math.PI * 2);
            ctx.arc(eyeRX, sy + eyeYOffset, 2, 0, Math.PI * 2);
            ctx.fill();

            // Mouth (angry)
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height * 0.65, this.width * 0.2, 0, Math.PI);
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