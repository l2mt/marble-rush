import { TILE_SIZE } from '../utils/constants.js';
import { drawSprite } from '../utils/spriteAssets.js';
import { audio as defaultAudio } from '../core/Audio.js';
import { Entity } from './Entity.js';

export class EnemyProjectile {
    constructor(x, y, direction) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.vx = 200 * direction;
        this.vy = 0;
        this.radius = 6;
        this.active = true;
        this.life = 3; // 3 seconds lifetime
    }

    update(dt, ctx) {
        const { level } = ctx;
        if (!this.active) return;

        this.life -= dt;
        if (this.life <= 0) {
            this.active = false;
            return;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Check bounds
        if (this.x < 0 || this.x > level.width || this.y < 0 || this.y > level.height) {
            this.active = false;
            return;
        }

        // Check wall collision
        const tile = level.getTileAt(this.x, this.y);
        if (tile && tile.type === 1) {
            this.active = false;
        }
    }

    draw(ctx, camera) {
        if (!this.active) return;

        const sx = this.x - camera.x;
        const sy = this.y - camera.y;

        ctx.fillStyle = '#FF6B6B';
        ctx.beginPath();
        ctx.arc(sx, sy, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

export class ShootingEnemy extends Entity {
    constructor(x, y, audioParam = null) {
        super(x, y, TILE_SIZE, TILE_SIZE);
        this.audio = audioParam || defaultAudio;

        this.shootCooldown = 0;
        this.shootInterval = 2.5; // Seconds between shots
        this.detectionRange = 300;
        this.projectiles = [];

        this.isDead = false;
        this.squishTimer = 0;
    }

    update(dt, ctx) {
        const { level, player, particles } = ctx;
        if (this.isDead) {
            this.squishTimer += dt;
            this.projectiles = []; // Clear any in-flight shots so they can't kill after death
            return;
        }

        this.shootCooldown -= dt;

        // Shoot if player is within range and cooldown ready
        const dx = player.x - (this.x + this.width / 2);
        const dy = player.y - (this.y + this.height / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < this.detectionRange && this.shootCooldown <= 0) {
            const direction = Math.sign(dx) || 1;
            this.projectiles.push(new EnemyProjectile(
                this.x + this.width / 2,
                this.y + this.height / 2,
                direction
            ));
            this.shootCooldown = this.shootInterval;
        }

        // Update projectiles
        this.projectiles.forEach(p => p.update(dt, { level }));
        this.projectiles = this.projectiles.filter(p => p.active);
    }

    draw(ctx, camera, theme = null) {
        if (this.isDead && this.squishTimer > 0.5) return;

        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        if (drawSprite(ctx, 'enemyShooter', sx - 6, sy - 10, this.width + 12, this.height + 14)) {
            this.projectiles.forEach(p => p.draw(ctx, camera));
            return;
        }
        const pot = theme ? theme.platformDark : '#8B4513';
        const body = this.isDead ? '#555' : (theme ? theme.tileTop : '#2ECC71');
        const mouth = theme ? theme.hazardDark : '#C0392B';

        // Plant pot
        ctx.fillStyle = pot;
        ctx.fillRect(sx + 8, sy + 25, 24, 15);

        // Plant body
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.ellipse(sx + 20, sy + 20, 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!this.isDead) {
            // Mouth (shooting)
            ctx.fillStyle = mouth;
            ctx.beginPath();
            ctx.arc(sx + 20, sy + 22, 6, 0, Math.PI);
            ctx.fill();

            // Eyes
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(sx + 15, sy + 15, 3, 0, Math.PI * 2);
            ctx.arc(sx + 25, sy + 15, 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(sx + 15, sy + 15, 1.5, 0, Math.PI * 2);
            ctx.arc(sx + 25, sy + 15, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw projectiles
        this.projectiles.forEach(p => p.draw(ctx, camera));
    }
}
