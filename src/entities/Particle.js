import { randomRange } from '../utils/constants.js';

export class Particle {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; this.life = 1.0;
        const angle = Math.random() * Math.PI * 2;
        const speed = randomRange(20, 150);
        if (type === 'dust') {
            this.vx = Math.cos(angle) * speed * 0.5; this.vy = -randomRange(20, 80);
            this.decay = 4; this.size = randomRange(2, 6); this.color = '255, 255, 255';
        } else if (type === 'sparkle') { // Coin collection
            this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
            this.decay = 2; this.size = randomRange(2, 5); this.color = '255, 215, 0';
        } else if (type === 'boost') { // Speed pad
            this.vx = -Math.abs(Math.cos(angle) * speed * 3); // Trail behind
            this.vy = Math.sin(angle) * 50;
            this.decay = 2; this.size = randomRange(3, 7); this.color = '0, 229, 255';
        } else if (type === 'explosion' || type === 'enemy_death') {
            this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
            this.decay = 3; this.size = randomRange(4, 8); this.color = '220, 20, 60'; // Crimson
        } else if (type === 'confetti') {
            this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
            this.decay = 1; this.size = randomRange(3, 6);
            const r = Math.floor(Math.random() * 255);
            const g = Math.floor(Math.random() * 255);
            const b = Math.floor(Math.random() * 255);
            this.color = `${r},${g},${b}`;
        } else {
            // Generic
            this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
            this.decay = 2; this.size = 4; this.color = '255,255,255';
        }
    }
    update(dt) { this.x += this.vx * dt; this.y += this.vy * dt; this.life -= this.decay * dt; }
    draw(ctx, camera) {
        if (this.life <= 0) return;
        ctx.fillStyle = `rgba(${this.color},${this.life})`;
        ctx.beginPath(); ctx.arc(this.x - camera.x, this.y - camera.y, this.size, 0, Math.PI * 2); ctx.fill();
    }
}

const MAX_PARTICLES = 500;

export class ParticleSystem {
    constructor() { this.particles = []; }
    emit(x, y, type, count = 5) {
        for (let i = 0; i < count; i++) {
            if (this.particles.length >= MAX_PARTICLES) {
                // Evict the oldest lower-priority particle
                this.particles.shift();
            }
            this.particles.push(new Particle(x, y, type));
        }
    }
    update(dt) { this.particles.forEach(p => p.update(dt)); this.particles = this.particles.filter(p => p.life > 0); }
    draw(ctx, camera) { this.particles.forEach(p => p.draw(ctx, camera)); }
}
