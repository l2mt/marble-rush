import { GRAVITY, TERMINAL_VELOCITY, SKINS, TILE_SIZE, PROJECTILE, COLORS } from '../utils/constants.js';
import { Projectile } from './Projectile.js';

export class Player {
    constructor(x, y, particles) {
        this.particles = particles; this.x = x; this.y = y; this.radius = 14;
        this.vx = 0; this.vy = 0; this.moveSpeed = 450; this.jumpForce = 650;
        this.isGrounded = false; this.canDoubleJump = false; this.jumpsRemaining = 0;
        this.skin = SKINS.BLUE;
        this.score = 0;
        this.projectiles = [];
        this.power = null; // 'fire' | 'ice'
        this.shotCooldown = 0;
        this.facing = 1;
    }
    setSkin(skin) { this.skin = skin; }

    update(dt, input, level) {
        this.shotCooldown = Math.max(0, this.shotCooldown - dt);

        // Physics controls
        if (input.keys.left) { this.vx -= this.moveSpeed * 5 * dt; this.facing = -1; }
        if (input.keys.right) { this.vx += this.moveSpeed * 5 * dt; this.facing = 1; }

        if (input.consumeFirePress()) {
            this.tryShoot();
        }

        // Friction
        const friction = this.isGrounded ? 0.85 : 0.96;
        this.vx *= Math.pow(friction, dt * 60);

        // Limit speed (but allow boosts to exceed)
        if (Math.abs(this.vx) > this.moveSpeed && this.isGrounded && !input.keys.left && !input.keys.right) {
            this.vx *= 0.9; // Decelerate faster if overspeed
        }

        // Jump
        if (input.consumeJumpPress()) {
            if (this.isGrounded) {
                this.vy = -this.jumpForce;
                this.particles.emit(this.x, this.y + this.radius, 'dust', 5);
                this.isGrounded = false;
            } else if (this.canDoubleJump && this.jumpsRemaining > 0) {
                this.vy = -this.jumpForce * 0.9;
                this.jumpsRemaining--;
                this.particles.emit(this.x, this.y, 'sparkle', 8);
            }
        }

        this.vy += GRAVITY * dt;
        this.vy = Math.min(this.vy, TERMINAL_VELOCITY);

        this.x += this.vx * dt;
        if (this.x < this.radius) { this.x = this.radius; this.vx = 0; }
        if (this.x > level.width - this.radius) { this.x = level.width - this.radius; this.vx = 0; }
        this.handleCollisions(level, false);

        this.isGrounded = false;
        this.y += this.vy * dt;
        this.handleCollisions(level, true);

        this.updateProjectiles(dt, level);

        return this.checkInteractions(level);
    }

    tryShoot() {
        if (!this.power) return;
        if (this.shotCooldown > 0) return;
        const dir = this.facing >= 0 ? 1 : -1;
        const spawnX = this.x + dir * (this.radius + PROJECTILE.radius + 2);
        const spawnY = this.y;
        this.projectiles.push(new Projectile(spawnX, spawnY, dir, this.power));
        this.shotCooldown = PROJECTILE.cooldown[this.power];
    }

    updateProjectiles(dt, level) {
        let gainedScore = 0;
        for (const projectile of this.projectiles) {
            const res = projectile.update(dt, level, level.enemies, this.particles);
            if (res.hitEnemy) gainedScore += 100;
        }
        if (gainedScore > 0) this.score += gainedScore;
        this.projectiles = this.projectiles.filter(p => p.active);
    }

    handleCollisions(level, vertical) {
        const buffer = 5;
        let checkPoints;

        if (vertical) {
            const direction = this.vy >= 0 ? 1 : -1;
            const probeDepth = 3 * direction; // Slightly deeper probe
            const checkY = this.y + (this.radius * direction) + probeDepth;
            checkPoints = [{ x: this.x - this.radius + buffer, y: checkY }, { x: this.x + this.radius - buffer, y: checkY }];
        } else {
            const direction = this.vx > 0 ? 1 : -1;
            const checkX = this.x + (this.radius * direction);
            checkPoints = [{ x: checkX, y: this.y - this.radius + buffer }, { x: checkX, y: this.y + this.radius - buffer }];
        }

        for (let p of checkPoints) {
            const tile = level.getTileAt(p.x, p.y);
            if (tile) {
                // Solid Block
                if (tile.type === 1 || tile.type === 10) {
                    // Semisolid check (10)
                    if (tile.type === 10) {
                        if (vertical && this.vy >= 0 && this.y + this.radius <= tile.y + 10) {
                            // Treat as solid only if falling and above
                        } else {
                            continue; // Ignore collision
                        }
                    }

                    if (vertical) {
                        if (this.vy >= 0) { // Landing
                            this.y = tile.y - this.radius;
                            this.isGrounded = true;
                            this.vy = 0;
                            this.jumpsRemaining = this.canDoubleJump ? 1 : 0;
                        } else { // Ceiling
                            this.y = tile.y + TILE_SIZE + this.radius;
                            this.vy = 0;
                        }
                    } else { // Horizontal
                        if (this.vx > 0) this.x = tile.x - this.radius;
                        else this.x = tile.x + TILE_SIZE + this.radius;
                        this.vx = 0;
                    }
                    return;
                }
                // Special Mechanics Blocks
                else if (tile.type === 13 && vertical && this.vy >= 0) { // Spring
                    this.vy = -1200; // Super bounce
                    this.isGrounded = false;
                    this.particles.emit(this.x, this.y + this.radius, 'dust', 8);
                }
                else if (tile.type === 14) { // Boost Right
                    this.vx = 800;
                    this.particles.emit(this.x, this.y + this.radius, 'boost', 2);
                }
            }
        }
    }

    checkInteractions(level) {
        const tile = level.getTileAt(this.x, this.y);
        if (tile && tile.type === 4) return 'DEAD';

        // Enemies
        for (const enemy of level.enemies) {
            if (enemy.isDead) continue;
            if (this.x + this.radius > enemy.x && this.x - this.radius < enemy.x + enemy.width &&
                this.y + this.radius > enemy.y && this.y - this.radius < enemy.y + enemy.height) {
                if (this.vy > 0 && this.y < enemy.y + 10) {
                    enemy.isDead = true; this.vy = -400; this.score += 100;
                    this.particles.emit(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'enemy_death', 10);
                    this.jumpsRemaining = this.canDoubleJump ? 1 : 0;
                } else { return 'DEAD'; }
            }
        }
        // Collectibles
        for (const c of level.collectibles) {
            if (c.collected) continue;
            const dx = this.x - (c.x + TILE_SIZE / 2); const dy = this.y - (c.y + TILE_SIZE / 2);
            if (dx * dx + dy * dy < 900) {
                c.collected = true;
                if (c.type === 'P') {
                    this.canDoubleJump = true; this.jumpsRemaining = 1;
                    this.particles.emit(c.x, c.y, 'powerup', 10);
                } else if (c.type === 'FireFlower') {
                    this.power = 'fire';
                    this.shotCooldown = 0;
                    this.particles.emit(c.x, c.y, 'powerup', 10);
                } else if (c.type === 'IceFlower') {
                    this.power = 'ice';
                    this.shotCooldown = 0;
                    this.particles.emit(c.x, c.y, 'sparkle', 10);
                } else { // Coin
                    this.score += 50;
                    this.particles.emit(c.x, c.y, 'sparkle', 5);
                }
            }
        }
        // Goal
        const gdx = this.x - level.goalX; const gdy = this.y - level.goalY;
        if (gdx * gdx + gdy * gdy < 1600) return 'WIN';
        return null;
    }

    draw(ctx, camera) {
        this.projectiles.forEach(p => p.draw(ctx, camera));
        const sx = this.x - camera.x; const sy = this.y - camera.y;
        ctx.save();
        // After images for speed
        if (Math.abs(this.vx) > 600) {
            ctx.globalAlpha = 0.3;
            ctx.beginPath(); ctx.arc(sx - this.vx * 0.02, sy, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.skin.stops[0].c; ctx.fill();
            ctx.globalAlpha = 1.0;
        }

        if (this.canDoubleJump) {
            ctx.strokeStyle = `rgba(255, 215, 0, ${0.5 + Math.sin(Date.now() / 100) * 0.2})`;
            ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, this.radius + 4, 0, Math.PI * 2); ctx.stroke();
        }
        if (this.power) {
            const glow = this.power === 'fire' ? COLORS.projectileFire : COLORS.projectileIce;
            ctx.strokeStyle = glow;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, this.radius + 7, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.translate(sx, sy);
        // Rolling effect
        const roll = (this.x / this.radius);
        ctx.rotate(roll);

        const grad = ctx.createRadialGradient(-5, -5, 3, 0, 0, 14);
        grad.addColorStop(0, this.skin.stops[0].c); grad.addColorStop(1, this.skin.stops[1].c);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        // Stripe for seeing roll
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();

        ctx.restore();
    }
}
