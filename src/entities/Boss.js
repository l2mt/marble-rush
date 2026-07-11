import { TILE_SIZE, GRAVITY, TERMINAL_VELOCITY, VISUAL_THEMES, UI_COLORS } from '../utils/constants.js';
import { drawSprite } from '../utils/spriteAssets.js';
import { FlyingEnemy } from './FlyingEnemy.js';
import { Entity } from './Entity.js';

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
    },
    skyline: {
        name: 'SKYLINE TYRANT', width: 76, height: 84, health: 5,
        color: '#1A0033', accentColor: '#FF006E', behavior: 'tyrant',
        floatAmplitude: 28, diveSpeed: 600, dashSpeed: 580,
        attackCooldown: 2.4, detectionRange: 360, maxAdds: 2
    }
};

export class Boss extends Entity {
    constructor(x, y, type = 'crusher') {
        const cfg = BOSS_CONFIGS[type] || BOSS_CONFIGS.crusher;
        // Gravity Lord and Skyline Tyrant hover a couple of tiles above their spawn point
        const startY = (type === 'gravity' || type === 'skyline') ? y - TILE_SIZE * 2 : y;
        super(x, startY, cfg.width, cfg.height);
        this.type = type;
        this.name = cfg.name;
        this.baseY = this.y; // For floating behavior
        this.health = cfg.health;
        this.maxHealth = cfg.health;
        this.color = cfg.color;
        this.behavior = cfg.behavior;
        this.cfg = cfg;
        this.theme = VISUAL_THEMES[this.themeKeyForType(type)];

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

    themeKeyForType(type) {
        if (type === 'mecha') return 'speed';
        if (type === 'gravity') return 'kaizo';
        if (type === 'skyline') return 'neon';
        return 'hill';
    }

    spriteKeyForType() {
        if (this.type === 'mecha') return 'bossMecha';
        if (this.type === 'gravity') return 'bossGravity';
        if (this.type === 'skyline') return 'bossSkyline';
        return 'bossCrusher';
    }

    update(dt, ctx) {
        const { level, player, particles } = ctx;
        if (this.state === 'DEAD') {
            this.deathTimer += dt;
            this.vx = 0;
            this.vy = Math.min(this.vy + GRAVITY * dt, TERMINAL_VELOCITY);
            this.applyGroundPhysics(dt, level);
            return;
        }

        this.flashTimer = Math.max(0, this.flashTimer - dt);
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);

        if (this.behavior === 'jumping') this.updateJumping(dt, ctx);
        else if (this.behavior === 'dashing') this.updateDashing(dt, ctx);
        else if (this.behavior === 'floating') this.updateFloating(dt, ctx);
        else if (this.behavior === 'tyrant') this.updateTyrant(dt, ctx);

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

    updateJumping(dt, ctx) {
        const { level, player, particles } = ctx;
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

    updateDashing(dt, ctx) {
        const { level, player, particles } = ctx;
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

    updateFloating(dt, ctx) {
        const { level, player, particles } = ctx;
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

    updateTyrant(dt, ctx) {
        const { level, player, particles } = ctx;
        this.floatTime += dt;
        const hpPct = this.health / this.maxHealth;
        // Phase 1: ranged hover+dive. Phase 2: same + summon drones. Phase 3: rapid dash sweeps.
        const phase = hpPct > 0.6 ? 1 : hpPct > 0.3 ? 2 : 3;

        if (this.state === 'IDLE') {
            this.vx = 0;
            this.vy = 0;
            this.y = this.baseY + Math.sin(this.floatTime * 2.5) * this.cfg.floatAmplitude;

            const dx = player.x - (this.x + this.width / 2);
            if (Math.abs(dx) > 20) this.x += Math.sign(dx) * 110 * dt;

            if (Math.abs(dx) < this.cfg.detectionRange && this.attackCooldown <= 0) {
                if (phase === 3) {
                    this.state = 'DASHING';
                    this.dashDir = Math.sign(dx) || 1;
                    this.vx = this.dashDir * this.cfg.dashSpeed;
                    if (particles) particles.emit(this.x + this.width / 2, this.y + this.height / 2, 'boost', 8);
                } else {
                    this.state = 'DIVING';
                    this.vy = this.cfg.diveSpeed;
                    if (phase === 2) {
                        const aliveAdds = level.flyingEnemies.filter(e => e.isBossAdd && !e.isDead).length;
                        if (aliveAdds < this.cfg.maxAdds) {
                            const droneWidth = 32;
                            const droneX = Math.max(0, Math.min(this.x + (Math.random() < 0.5 ? -120 : 120), level.width - droneWidth));
                            const droneY = Math.max(40, this.baseY - 40);
                            const drone = new FlyingEnemy(droneX, droneY);
                            drone.isBossAdd = true;
                            level.flyingEnemies.push(drone);
                            if (particles) particles.emit(droneX + 16, droneY + 12, 'boost', 6);
                        }
                    }
                }
            }
        } else if (this.state === 'DIVING') {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            const feetY = this.y + this.height + 1;
            const midX = this.x + this.width / 2;
            const groundTile = level.getTileAt(midX, feetY);
            const maxY = level.height - this.height;
            if ((groundTile && groundTile.type === 1) || this.y >= maxY) {
                if (groundTile && groundTile.type === 1) this.y = groundTile.y - this.height;
                else this.y = maxY;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height, 'explosion', 14);
                this.state = 'RISING';
                this.vy = -this.cfg.diveSpeed * 0.85;
            }
        } else if (this.state === 'RISING') {
            this.y += this.vy * dt;
            if (this.y <= this.baseY) {
                this.y = this.baseY;
                this.state = 'IDLE';
                this.attackCooldown = this.cfg.attackCooldown * (phase === 2 ? 0.85 : 1);
                this.floatTime = 0;
            }
        } else if (this.state === 'DASHING') {
            this.vy += GRAVITY * 0.25 * dt; // light gravity, mostly horizontal
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            const probeX = this.dashDir > 0 ? this.x + this.width + 2 : this.x - 2;
            const wall = level.getTileAt(probeX, this.y + this.height / 2);
            const ground = level.getTileAt(this.x + this.width / 2, this.y + this.height + 1);
            const arenaStart = Math.max(0, level.width - 400);
            const arenaEnd = level.width - this.width - 20;
            const hitArenaEdge = this.x <= arenaStart || this.x >= arenaEnd;
            const hitFloor = (ground && ground.type === 1) || this.y >= level.height - this.height;
            if ((wall && wall.type === 1) || hitArenaEdge || hitFloor || Math.abs(this.vx) < 30) {
                this.state = 'IDLE';
                this.vx = 0;
                this.vy = 0;
                this.x = Math.max(arenaStart, Math.min(this.x, arenaEnd));
                this.y = this.baseY;
                this.attackCooldown = this.cfg.attackCooldown * 0.55;
                if (particles) particles.emit(this.x + this.width / 2, this.y + this.height / 2, 'explosion', 8);
            } else {
                this.vx *= Math.pow(0.95, dt * 60);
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
        const spritePad = this.type === 'skyline' ? 20 : 14;
        if (drawSprite(ctx, this.spriteKeyForType(), sx - spritePad, sy - spritePad, this.width + spritePad * 2, this.height + spritePad * 2)) {
            if (flash) {
                ctx.save();
                ctx.globalAlpha = 0.45;
                ctx.fillStyle = UI_COLORS.white;
                ctx.fillRect(sx, sy, this.width, this.height);
                ctx.restore();
            }
            this.drawHealthBar(ctx, sx, sy);
            return;
        }
        const eyeYOffset = this.height * 0.3;
        const eyeLX = sx + this.width * 0.25;
        const eyeRX = sx + this.width * 0.75;
        const bodyColor = flash ? UI_COLORS.white : (this.theme ? this.theme.tileBodyDark : this.color);
        const accent = this.theme ? this.theme.accent : (this.cfg.accentColor || this.color);

        if (this.type === 'gravity') {
            // Floating orb with halo
            ctx.strokeStyle = flash ? UI_COLORS.white : accent;
            ctx.globalAlpha = flash ? 1 : 0.55;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height / 2, this.width / 2 + 6 + Math.sin(this.floatTime * 4) * 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height / 2, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height / 2, this.width / 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'mecha') {
            // Metallic body with bolts
            ctx.fillStyle = bodyColor;
            ctx.fillRect(sx, sy, this.width, this.height);
            if (!flash) {
                ctx.fillStyle = accent;
                ctx.fillRect(sx + 4, sy + 4, 4, 4);
                ctx.fillRect(sx + this.width - 8, sy + 4, 4, 4);
                ctx.fillRect(sx + 4, sy + this.height - 8, 4, 4);
                ctx.fillRect(sx + this.width - 8, sy + this.height - 8, 4, 4);
                ctx.fillRect(sx + 10, sy + this.height / 2 - 3, this.width - 20, 6);
            }
        } else if (this.type === 'skyline') {
            // Dark silhouette with neon-magenta crown and glow
            const glowPulse = 0.5 + 0.5 * Math.sin(this.floatTime * 5);

            // Neon halo
            if (!flash) {
                ctx.strokeStyle = accent;
                ctx.globalAlpha = 0.25 + glowPulse * 0.35;
                ctx.lineWidth = 6;
                ctx.strokeRect(sx - 4, sy - 4, this.width + 8, this.height + 8);
                ctx.globalAlpha = 1;
            }

            // Body
            ctx.fillStyle = bodyColor;
            ctx.fillRect(sx, sy, this.width, this.height);

            if (!flash) {
                // Crown spikes
                ctx.fillStyle = accent;
                const spikes = 5;
                for (let i = 0; i < spikes; i++) {
                    const sxi = sx + (i + 0.5) * (this.width / spikes);
                    ctx.beginPath();
                    ctx.moveTo(sxi - 5, sy);
                    ctx.lineTo(sxi, sy - 12);
                    ctx.lineTo(sxi + 5, sy);
                    ctx.closePath();
                    ctx.fill();
                }
                // Antenna with glowing tip
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(sx + this.width / 2, sy - 12);
                ctx.lineTo(sx + this.width / 2, sy - 22);
                ctx.stroke();
                ctx.fillStyle = accent;
                ctx.globalAlpha = 0.6 + glowPulse * 0.4;
                ctx.beginPath();
                ctx.arc(sx + this.width / 2, sy - 24, 3 + glowPulse * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;

                // Window-grid chest pattern
                ctx.fillStyle = 'rgba(255, 0, 110, 0.35)';
                for (let row = 0; row < 3; row++) {
                    for (let col = 0; col < 3; col++) {
                        ctx.fillRect(sx + 12 + col * 18, sy + 28 + row * 14, 8, 8);
                    }
                }
            }
        } else {
            // Default: Crusher
            ctx.fillStyle = bodyColor;
            ctx.fillRect(sx, sy, this.width, this.height);
            if (!flash) {
                ctx.fillStyle = accent;
                ctx.fillRect(sx + 8, sy + 8, this.width - 16, 8);
                ctx.fillRect(sx + 14, sy + this.height - 18, this.width - 28, 8);
            }
        }

        if (!flash) {
            const eyeColor = this.type === 'gravity' ? UI_COLORS.white : accent;
            ctx.fillStyle = eyeColor;
            ctx.beginPath();
            ctx.arc(eyeLX, sy + eyeYOffset, 5, 0, Math.PI * 2);
            ctx.arc(eyeRX, sy + eyeYOffset, 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = UI_COLORS.black;
            ctx.beginPath();
            ctx.arc(eyeLX, sy + eyeYOffset, 2, 0, Math.PI * 2);
            ctx.arc(eyeRX, sy + eyeYOffset, 2, 0, Math.PI * 2);
            ctx.fill();

            // Mouth (angry)
            ctx.strokeStyle = UI_COLORS.black;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx + this.width / 2, sy + this.height * 0.65, this.width * 0.2, 0, Math.PI);
            ctx.stroke();
        }

        this.drawHealthBar(ctx, sx, sy);
    }

    drawHealthBar(ctx, sx, sy) {
        if (this.health <= 0) return;
        const barWidth = 60;
        const barHeight = 8;
        const barX = sx + (this.width - barWidth) / 2;
        const barY = sy - 15;

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = healthPercent > 0.5 ? UI_COLORS.success : healthPercent > 0.25 ? UI_COLORS.warning : UI_COLORS.danger;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);

        ctx.strokeStyle = UI_COLORS.white;
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }
}
