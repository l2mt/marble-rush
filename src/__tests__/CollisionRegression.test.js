import { describe, expect, it, vi } from 'vitest';
import { Player } from '../entities/Player.js';
import { Projectile } from '../entities/Projectile.js';
import { NullAudio } from './doubles/NullAudio.js';

function makeInput() {
    return {
        keys: { left: false, right: false },
        consumeFirePress: vi.fn(() => false),
        consumeJumpPress: vi.fn(() => false)
    };
}

function makeLevel(overrides = {}) {
    return {
        width: 800,
        height: 600,
        enemies: [],
        flyingEnemies: [],
        shootingEnemies: [],
        collectibles: [],
        boss: null,
        goalX: 2000,
        goalY: 2000,
        getTileAt: vi.fn(() => ({ type: 0, x: 0, y: 0 })),
        ...overrides
    };
}

describe('collision regression coverage', () => {
    it('detects a flying enemy crossed during a fast player fall', () => {
        const particles = { emit: vi.fn() };
        const player = new Player(100, 100, particles, new NullAudio());
        const flyer = { x: 90, y: 115, width: 32, height: 24, isDead: false };
        const level = makeLevel({ flyingEnemies: [flyer] });

        player.vy = 1200;
        const result = player.update(0.05, makeInput(), level);

        expect(result).toBeNull();
        expect(flyer.isDead).toBe(true);
        expect(player.vy).toBe(-400);
    });

    it('detects an ice projectile hit during a movement substep', () => {
        const projectile = new Projectile(0, 100, 1, 'ice', new NullAudio());
        const enemy = { x: 30, y: 80, width: 16, height: 24, isDead: false };
        const level = makeLevel({ enemies: [enemy] });

        const result = projectile.update(0.1, { level, particles: { emit: vi.fn() } });

        expect(result).toEqual({ hitEnemy: true, bossDefeated: false });
        expect(enemy.isDead).toBe(true);
        expect(projectile.active).toBe(false);
    });

    it('collects an item only once across several overlapping substeps', () => {
        const player = new Player(100, 100, { emit: vi.fn() }, new NullAudio());
        const coin = { x: 80, y: 120, type: 'o', collected: false };
        const level = makeLevel({ collectibles: [coin] });

        player.vy = 1200;
        player.update(0.05, makeInput(), level);

        expect(coin.collected).toBe(true);
        expect(player.score).toBe(50);
    });

    it('stops movement at a goal found during a substep', () => {
        const player = new Player(100, 100, { emit: vi.fn() }, new NullAudio());
        const level = makeLevel({ goalX: 100, goalY: 120 });

        player.vy = 1200;

        expect(player.update(0.05, makeInput(), level)).toBe('WIN');
        expect(player.y).toBe(120);
    });

    it('does not let enemy stomp grace suppress a boss collision', () => {
        const player = new Player(100, 100, { emit: vi.fn() }, new NullAudio());
        const boss = {
            x: 90,
            y: 90,
            width: 32,
            height: 32,
            state: 'IDLE',
            takeDamage: vi.fn(() => false)
        };
        const level = makeLevel({ boss });

        player.enemyStompGrace = 0.1;

        expect(player._resolveEntityInteractions(level)).toBe('DEAD');
    });

    it('prioritizes death over a boss defeat at the same position', () => {
        const player = new Player(100, 130, { emit: vi.fn() }, new NullAudio());
        const boss = {
            x: 90,
            y: 140,
            width: 32,
            height: 32,
            state: 'IDLE',
            takeDamage: vi.fn(() => true)
        };
        const flyer = { x: 90, y: 100, width: 32, height: 20, isDead: false };
        const level = makeLevel({ boss, flyingEnemies: [flyer] });

        player.vy = 600;

        expect(player._resolveEntityInteractions(level, 0.05)).toBe('DEAD');
    });
});
