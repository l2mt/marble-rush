import { COLORS, PROJECTILE, TERMINAL_VELOCITY, TILE_SIZE } from '../utils/constants.js';
import { audio as defaultAudio } from '../core/Audio.js';
import { Entity } from './Entity.js';

export class Projectile extends Entity {
    constructor(x, y, direction, type, audioParam = null) {
        super(x, y, PROJECTILE.radius * 2, PROJECTILE.radius * 2);
        this.audio = audioParam || defaultAudio;
        this.direction = Math.sign(direction) || 1;
        this.type = type; // 'fire' | 'ice'
        this.radius = PROJECTILE.radius;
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

    update(dt, ctx) {
        const { level, particles } = ctx;
        if (!this.active) return { hitEnemy: false, bossDefeated: false };
        this.life -= dt;
        if (this.life <= 0) { this.active = false; return { hitEnemy: false, bossDefeated: false }; }

        if (this.gravity) {
            this.vy += this.gravity * dt;
            this.vy = Math.min(this.vy, TERMINAL_VELOCITY);
        }

        const maxStep = TILE_SIZE / 2;
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(this.vx), Math.abs(this.vy)) * dt / maxStep));
        const stepDt = dt / steps;
        for (let i = 0; i < steps; i++) {
            this.x += this.vx * stepDt;
            this.y += this.vy * stepDt;

            // Offscreen/out of bounds
            if (this.x < -this.radius || this.x > level.width + this.radius || this.y > level.height + this.radius || this.y < -this.radius) {
                this.active = false;
                return { hitEnemy: false, bossDefeated: false };
            }

            // World collision (treat only solid walls as blocking)
            const tile = level.getTileAt(this.x, this.y);
            if (tile && tile.type === 1) {
                this.active = false;
                if (particles) particles.emit(this.x, this.y, 'sparkle', 4);
                return { hitEnemy: false, bossDefeated: false };
            }

            // Sample dynamic entities at each movement substep as well. Otherwise
            // a fast ice projectile can cross a small enemy between frame endpoints.
            const entityHit = this._resolveEntityCollision(level, particles);
            if (entityHit) return entityHit;
        }

        return { hitEnemy: false, bossDefeated: false };
    }

    _resolveEntityCollision(level, particles) {
        // Check collision vs every enemy type
        const enemyLists = [level.enemies, level.flyingEnemies, level.shootingEnemies];
        for (const list of enemyLists) {
            if (!list) continue;
            for (const enemy of list) {
                if (enemy.isDead) continue;
                if (this.x + this.radius > enemy.x && this.x - this.radius < enemy.x + enemy.width &&
                    this.y + this.radius > enemy.y && this.y - this.radius < enemy.y + enemy.height) {
                    enemy.isDead = true;
                    this.active = false;
                    if (particles) particles.emit(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'enemy_death', 6);
                    this.audio.play('enemy_death');
                    return { hitEnemy: true, bossDefeated: false };
                }
            }
        }

        // Boss collision
        if (level.boss && level.boss.state !== 'DEAD') {
            const boss = level.boss;
            if (this.x + this.radius > boss.x && this.x - this.radius < boss.x + boss.width &&
                this.y + this.radius > boss.y && this.y - this.radius < boss.y + boss.height) {
                const defeated = boss.takeDamage(1, particles);
                this.active = false;
                this.audio.play(defeated ? 'boss_defeated' : 'boss_hit');
                return { hitEnemy: true, bossDefeated: defeated };
            }
        }

        return null;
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
