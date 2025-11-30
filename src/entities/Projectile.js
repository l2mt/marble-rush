import { PROJECTILE, COLORS } from '../utils/constants.js';

export class Projectile {
    constructor(x, y, direction, type) {
        this.x = x; this.y = y;
        this.direction = Math.sign(direction) || 1;
        this.type = type; // 'fire' | 'ice'
        this.radius = PROJECTILE.radius;
        this.active = true;
        this.life = PROJECTILE.lifeTime;

        if (type === 'fire') {
            this.vx = PROJECTILE.fireSpeed * this.direction;
            this.vy = 0;
            this.gravity = 0;
            this.color = COLORS.projectileFire;
        } else {
            this.vx = PROJECTILE.iceSpeed * this.direction;
            this.vy = -PROJECTILE.iceInitialLift;
            this.gravity = PROJECTILE.iceGravity;
            this.color = COLORS.projectileIce;
        }
    }

    update(dt, level, enemies, particles) {
        if (!this.active) return { hitEnemy: false };
        this.life -= dt;
        if (this.life <= 0) { this.active = false; return { hitEnemy: false }; }

        if (this.gravity) this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Offscreen/out of bounds
        if (this.x < -this.radius || this.x > level.width + this.radius || this.y > level.height + this.radius || this.y < -this.radius) {
            this.active = false;
            return { hitEnemy: false };
        }

        // World collision (treat any non-empty tile as blocking)
        const tile = level.getTileAt(this.x, this.y);
        if (tile && tile.type !== 0) {
            this.active = false;
            if (particles) particles.emit(this.x, this.y, 'sparkle', 4);
            return { hitEnemy: false };
        }

        // Enemy collision
        for (const enemy of enemies) {
            if (enemy.isDead) continue;
            if (this.x + this.radius > enemy.x && this.x - this.radius < enemy.x + enemy.width &&
                this.y + this.radius > enemy.y && this.y - this.radius < enemy.y + enemy.height) {
                enemy.isDead = true;
                this.active = false;
                if (particles) particles.emit(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'enemy_death', 6);
                return { hitEnemy: true };
            }
        }
        return { hitEnemy: false };
    }

    draw(ctx, camera) {
        if (!this.active) return;
        const sx = this.x - camera.x; const sy = this.y - camera.y;

        ctx.save();
        ctx.translate(sx, sy);
        if (this.type === 'fire') {
            ctx.fillStyle = this.color;
            ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, Math.PI * 2); ctx.fill();
            // Tail
            ctx.globalAlpha = 0.6;
            ctx.scale(this.direction, 1);
            ctx.beginPath();
            ctx.moveTo(-this.radius, -4);
            ctx.lineTo(-this.radius - 8, 0);
            ctx.lineTo(-this.radius, 4);
            ctx.closePath();
            ctx.fill();
        } else { // ice
            ctx.fillStyle = this.color;
            ctx.rotate(Math.PI / 4);
            ctx.fillRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
        }
        ctx.restore();
    }
}
