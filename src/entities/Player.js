import { BOOST_FX_COOLDOWN, COLORS, ENEMY_STOMP_GRACE, GRAVITY, PROJECTILE, SKINS, TERMINAL_VELOCITY, TILE_SIZE } from '../utils/constants.js';
import { Projectile } from './Projectile.js';
import { audio as defaultAudio } from '../core/Audio.js';
import { Entity } from './Entity.js';
import { drawSpriteFrame } from '../utils/spriteAssets.js';

export const MAX_LIVES = 3;

export class Player extends Entity {
    constructor(x, y, particles, audioParam = null) {
        super(x, y, 28, 28); // radius=14 → width/height=28
        this.audio = audioParam || defaultAudio;
        this.particles = particles; this.radius = 14;
        this.vx = 0; this.vy = 0; this.moveSpeed = 450; this.jumpForce = 780;
        this.isGrounded = false; this.canDoubleJump = false; this.jumpsRemaining = 0;
        this.skin = SKINS.BLUE;
        this.score = 0;
        this.lives = MAX_LIVES;
        this.projectiles = [];
        this.power = null; // 'fire' | 'ice'
        this.shotCooldown = 0;
        this.facing = 1;
        this.bossStompImmunity = 0;
        this.enemyStompGrace = 0;
        this.boostFxCooldown = 0;
        this.currentAnimation = 'idle';
        this.animationTime = 0;
        this.shootVisualTimer = 0;
    }
    setSkin(skin) {
        this.skin = skin;
        this.currentAnimation = 'idle';
        this.animationTime = 0;
    }

    update(dt, input, level) {
        this.shotCooldown = Math.max(0, this.shotCooldown - dt);
        this.bossStompImmunity = Math.max(0, this.bossStompImmunity - dt);
        this.enemyStompGrace = Math.max(0, this.enemyStompGrace - dt);
        this.boostFxCooldown = Math.max(0, this.boostFxCooldown - dt);
        this.shootVisualTimer = Math.max(0, this.shootVisualTimer - dt);

        this._applyInput(dt, input);
        this._integrateMotion(dt, input);
        this._handleJump(input);

        const maxStep = TILE_SIZE / 2;
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(this.vx), Math.abs(this.vy)) * dt / maxStep));
        const stepDt = dt / steps;

        let movementResult = null;
        for (let i = 0; i < steps; i++) {
            // Keep the downward velocity for the whole substep. Tile resolution can
            // zero it before entity collision is checked, which would turn a valid
            // fast stomp into a side hit.
            const stompVy = this.vy;
            this.x += this.vx * stepDt;
            if (this.x < this.radius) { this.x = this.radius; this.vx = 0; }
            if (this.x > level.width - this.radius) { this.x = level.width - this.radius; this.vx = 0; }
            this._resolveTileCollisions(level, false, stepDt);

            this.isGrounded = false;
            this.y += this.vy * stepDt;
            this._resolveTileCollisions(level, true, stepDt);

            // Tile movement is already stepped to prevent tunneling. Check dynamic
            // entities at the same cadence so a fast fall cannot skip a flyer.
            movementResult = this._resolveEntityInteractions(level, stepDt, stompVy);
            if (movementResult) break;
        }

        this._updateAndScoreProjectiles(dt, level);
        this._updateCharacterAnimation(dt, input);

        const result = movementResult || this._resolveEntityInteractions(level, dt);
        if (this.projectileBossDefeated && result !== 'DEAD') {
            this.score += 500;
            return 'BOSS_DEFEATED';
        }
        if (result === 'DEAD') this._forceCharacterAnimation('death');
        if (result === 'WIN') this._forceCharacterAnimation('victory');
        return result;
    }

    _applyInput(dt, input) {
        if (input.keys.left) { this.vx -= this.moveSpeed * 5 * dt; this.facing = -1; }
        if (input.keys.right) { this.vx += this.moveSpeed * 5 * dt; this.facing = 1; }
        if (input.consumeFirePress()) this.tryShoot();
    }

    _integrateMotion(dt, input) {
        const friction = this.isGrounded ? 0.85 : 0.96;
        this.vx *= Math.pow(friction, dt * 60);
        if (Math.abs(this.vx) > this.moveSpeed && this.isGrounded && !input.keys.left && !input.keys.right) {
            this.vx *= Math.pow(0.9, dt * 60);
        }
        this.vy += GRAVITY * dt;
        this.vy = Math.min(this.vy, TERMINAL_VELOCITY);
    }

    _handleJump(input) {
        if (!input.consumeJumpPress()) return;
        if (this.isGrounded) {
            this.vy = -this.jumpForce;
            this.particles.emit(this.x, this.y + this.radius, 'dust', 5);
            this.isGrounded = false;
            this.audio.play('jump');
        } else if (this.canDoubleJump && this.jumpsRemaining > 0) {
            this.vy = -this.jumpForce * 0.9;
            this.jumpsRemaining--;
            this.particles.emit(this.x, this.y, 'sparkle', 8);
            this.audio.play('double_jump');
        }
    }

    tryShoot() {
        if (!this.power) return;
        if (this.shotCooldown > 0) return;
        const dir = this.facing >= 0 ? 1 : -1;
        const spawnX = this.x + dir * (this.radius + PROJECTILE.radius + 2);
        const spawnY = this.y;
        this.projectiles.push(new Projectile(spawnX, spawnY, dir, this.power, this.audio));
        this.shotCooldown = PROJECTILE.cooldown[this.power];
        this.shootVisualTimer = this.skin.sprite?.shootDuration || 0;
        this.audio.play('shoot');
    }

    _updateCharacterAnimation(dt, input) {
        if (!this.skin.sprite) return;
        const nextAnimation = this._selectCharacterAnimation(input);
        if (nextAnimation !== this.currentAnimation) {
            this.currentAnimation = nextAnimation;
            this.animationTime = 0;
        } else {
            this.animationTime += dt;
        }
    }

    _forceCharacterAnimation(animation) {
        if (!this.skin.sprite || this.currentAnimation === animation) return;
        this.currentAnimation = animation;
        this.animationTime = 0;
    }

    _selectCharacterAnimation(input) {
        const config = this.skin.sprite;
        const keys = input?.keys || {};
        if (this.shootVisualTimer > 0) return 'shoot';
        if (!this.isGrounded) return this.vy < 0 ? 'jump' : 'fall';

        const speed = Math.abs(this.vx);
        const isSkidding = (keys.left && this.vx > config.skidSpeed) || (keys.right && this.vx < -config.skidSpeed);
        if (isSkidding) return 'skid';
        if (speed >= config.runSpeed) return 'run';
        if (speed >= config.walkSpeed) return 'walk';
        return 'idle';
    }

    _updateAndScoreProjectiles(dt, level) {
        let gainedScore = 0;
        this.projectileBossDefeated = false;
        for (const projectile of this.projectiles) {
            const res = projectile.update(dt, { level, particles: this.particles });
            if (res.hitEnemy) gainedScore += 100;
            if (res.bossDefeated) this.projectileBossDefeated = true;
        }
        if (gainedScore > 0) this.score += gainedScore;
        this.projectiles = this.projectiles.filter(p => p.active);
    }

    _resolveTileCollisions(level, vertical, dt) {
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
                        if (vertical && this.vy >= 0) {
                            // Check if we were previously above the platform
                            const prevY = this.y - (this.vy * dt);
                            if (prevY + this.radius <= tile.y + 5) { // +5 epsilon
                                // Valid landing
                            } else {
                                continue; // Ignore collision
                            }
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
                        // Corner slip logic: if hitting wall and there's air above, nudge up
                        if (this.vx !== 0) {
                            const aboveTile = level.getTileAt(p.x, p.y - TILE_SIZE);
                            if (!aboveTile || aboveTile.type === 0) {
                                // There's air above, try to slip over corner
                                if (Math.abs(this.vy) < 100) {
                                    const nudge = 240 * dt;
                                    const headTile = level.getTileAt(p.x, this.y - nudge - this.radius - 4);
                                    if (!headTile || headTile.type !== 1) {
                                        this.y -= nudge;
                                        break;
                                    }
                                }
                            }
                        }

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
                    this.audio.play('spring');
                }
                else if (tile.type === 14) { // Boost Right
                    this.vx = 800;
                    this._triggerBoostFx();
                }
                else if (tile.type === 15) { // Boost Left
                    this.vx = -800;
                    this._triggerBoostFx();
                }
            }
        }
    }

    _triggerBoostFx() {
        if (this.boostFxCooldown > 0) return;
        this.particles.emit(this.x, this.y + this.radius, 'boost', 2);
        this.audio.play('boost');
        this.boostFxCooldown = BOOST_FX_COOLDOWN;
    }

    _resolveEntityInteractions(level, dt = 1 / 60, stompVy = this.vy) {
        const tile = level.getTileAt(this.x, this.y);
        if (tile && tile.type === 4) return 'DEAD';

        let defeatedBoss = false;

        // Enemies
        for (const enemy of level.enemies) {
            if (enemy.isDead) continue;
            const result = this._collideWithEnemy(enemy, 100, dt, stompVy);
            if (result === 'DEAD') return 'DEAD';
        }

        // Boss collision
        if (this.bossStompImmunity <= 0 && level.boss && level.boss.state !== 'DEAD') {
            const boss = level.boss;
            // Check AABB collision
            if (this.x + this.radius > boss.x && this.x - this.radius < boss.x + boss.width &&
                this.y + this.radius > boss.y && this.y - this.radius < boss.y + boss.height) {

                // Stomp check: player was above the boss last frame and is now descending.
                // Using previous position avoids missing stomps when the overlap in this
                // frame is large (fast fall, tall boss, lag spike, or boss rushing upward).
                const playerBottom = this.y + this.radius;
                const prevPlayerBottom = playerBottom - stompVy * dt;
                const wasAboveBossTop = prevPlayerBottom <= boss.y + 4;

                if (stompVy > 0 && wasAboveBossTop) {
                    // Player jumped on boss - damage boss
                    const defeated = boss.takeDamage(1, this.particles);
                    this.y = boss.y - this.radius; // Snap to boss top to avoid re-collision
                    this.vy = -500; // Bounce off higher
                    // Brief invulnerability to boss contact: bosses that move up
                    // (Skyline Tyrant / Gravity Lord RISING at ~510 px/s) can catch
                    // up to the player on the next frame and re-trigger the AABB
                    // while vy is still negative, which would mis-classify the
                    // re-entry as DEAD. 0.4s covers the apex (~0.333s) plus margin.
                    this.bossStompImmunity = 0.4;
                    this.score += 200; // Bonus points for hitting boss
                    this.jumpsRemaining = this.canDoubleJump ? 1 : 0;
                    this.audio.play(defeated ? 'boss_defeated' : 'boss_hit');

                    if (defeated) {
                        // Keep resolving the current position so a simultaneous
                        // hostile collision can still take priority over the win.
                        defeatedBoss = true;
                    }
                } else {
                    // Player touched boss from side/bottom - death
                    return 'DEAD';
                }
            }
        }

        // Flying Enemies
        for (const enemy of level.flyingEnemies) {
            if (enemy.isDead) continue;
            const result = this._collideWithEnemy(enemy, 150, dt, stompVy);
            if (result === 'DEAD') return 'DEAD';
        }

        // Shooting Enemies
        for (const enemy of level.shootingEnemies) {
            if (enemy.isDead) continue;
            const result = this._collideWithEnemy(enemy, 150, dt, stompVy);
            if (result === 'DEAD') return 'DEAD';

            // Check projectile collision
            for (const proj of enemy.projectiles) {
                if (!proj.active) continue;
                const dx = this.x - proj.x;
                const dy = this.y - proj.y;
                if (dx * dx + dy * dy < (this.radius + proj.radius) * (this.radius + proj.radius)) {
                    return 'DEAD';
                }
            }
        }

        if (defeatedBoss) return 'BOSS_DEFEATED';
        // Collectibles
        for (const c of level.collectibles) {
            if (c.collected) continue;
            const dx = this.x - (c.x + TILE_SIZE / 2); const dy = this.y - (c.y + TILE_SIZE / 2);
            if (dx * dx + dy * dy < 900) {
                c.collected = true;
                if (c.type === 'P') {
                    this.canDoubleJump = true; this.jumpsRemaining = 1;
                    this.particles.emit(c.x, c.y, 'powerup', 10);
                    this.audio.play('powerup');
                } else if (c.type === 'FireFlower') {
                    this.power = 'fire';
                    this.particles.emit(c.x, c.y, 'powerup', 10);
                    this.audio.play('powerup');
                } else if (c.type === 'IceFlower') {
                    this.power = 'ice';
                    this.particles.emit(c.x, c.y, 'sparkle', 10);
                    this.audio.play('powerup');
                } else { // Coin
                    this.score += 50;
                    this.particles.emit(c.x, c.y, 'sparkle', 5);
                    this.audio.play('coin');
                }
            }
        }
        // Goal - only accessible if boss is defeated or no boss exists
        const bossDefeated = !level.boss || level.boss.state === 'DEAD';
        if (bossDefeated) {
            const gdx = this.x - level.goalX; const gdy = this.y - level.goalY;
            if (gdx * gdx + gdy * gdy < 1600) return 'WIN';
        }
        return null;
    }

    _collideWithEnemy(enemy, stompScore, dt, stompVy = this.vy) {
        if (!(this.x + this.radius > enemy.x && this.x - this.radius < enemy.x + enemy.width &&
            this.y + this.radius > enemy.y && this.y - this.radius < enemy.y + enemy.height)) {
            return null;
        }

        const prevBottom = (this.y + this.radius) - stompVy * dt;
        const wasAbove = prevBottom <= enemy.y + 4 || this.y < enemy.y + 10;
        if (stompVy > 0 && wasAbove) {
            enemy.isDead = true;
            this.vy = -400;
            this.score += stompScore;
            this.enemyStompGrace = ENEMY_STOMP_GRACE;
            this.particles.emit(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'enemy_death', 10);
            this.jumpsRemaining = this.canDoubleJump ? 1 : 0;
            this.audio.play('enemy_death');
            return 'STOMP';
        }

        if (this.enemyStompGrace > 0) return 'IGNORE';
        return 'DEAD';
    }

    draw(ctx, camera) {
        this.projectiles.forEach(p => p.draw(ctx, camera));
        const sx = this.x - camera.x; const sy = this.y - camera.y;
        ctx.save();
        // After images for speed
        if (Math.abs(this.vx) > 600) {
            const trailDrawn = this._drawCharacterSprite(ctx, sx - this.vx * 0.02, sy, 0.28);
            if (!trailDrawn) {
                ctx.globalAlpha = 0.3;
                ctx.beginPath(); ctx.arc(sx - this.vx * 0.02, sy, this.radius, 0, Math.PI * 2);
                ctx.fillStyle = this.skin.stops[0].c; ctx.fill();
                ctx.globalAlpha = 1.0;
            }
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
        if (this._drawCharacterSprite(ctx, sx, sy)) {
            ctx.restore();
            return;
        }
        this._drawMarble(ctx, sx, sy);
        ctx.restore();
    }

    _drawCharacterSprite(ctx, sx, sy, alpha = 1) {
        const config = this.skin.sprite;
        if (!config) return false;

        const animation = config.animations[this.currentAnimation] || config.animations.idle;
        const frame = this._animationFrame(animation);
        const drawX = sx - config.drawWidth * config.anchorX;
        const footY = sy + this.radius;
        const drawY = footY - config.drawHeight * config.anchorY;

        return drawSpriteFrame(
            ctx,
            config.spriteKey,
            frame,
            animation.row,
            config.frameWidth,
            config.frameHeight,
            drawX,
            drawY,
            config.drawWidth,
            config.drawHeight,
            { flipX: this.facing < 0, alpha }
        );
    }

    _animationFrame(animation) {
        const frame = Math.floor(this.animationTime * animation.fps);
        if (animation.loop) return frame % animation.frames;
        return Math.min(frame, animation.frames - 1);
    }

    _drawMarble(ctx, sx, sy) {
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
    }
}
