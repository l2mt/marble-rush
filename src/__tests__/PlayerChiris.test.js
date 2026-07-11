import { describe, expect, it, vi } from 'vitest';
import { createMockCanvas } from './setup.js';
import { Menu } from '../core/Menu.js';
import { Player } from '../entities/Player.js';
import { SKINS } from '../utils/constants.js';
import { NullAudio } from './doubles/NullAudio.js';

function makePlayer() {
    return new Player(100, 100, { emit: vi.fn() }, new NullAudio());
}

function makeInput(keys = {}) {
    return {
        keys: { left: false, right: false, ...keys },
        consumeFirePress: vi.fn(() => false),
        consumeJumpPress: vi.fn(() => false)
    };
}

function makeEnemy(overrides = {}) {
    return { x: 90, y: 120, width: 32, height: 24, isDead: false, ...overrides };
}

describe('Chiris player character', () => {
    it('selects animation states from player movement', () => {
        const player = makePlayer();
        player.setSkin(SKINS.CHIRIS);
        player.isGrounded = true;

        player.vx = 0;
        expect(player._selectCharacterAnimation(makeInput())).toBe('idle');

        player.vx = 120;
        expect(player._selectCharacterAnimation(makeInput())).toBe('walk');

        player.vx = 430;
        expect(player._selectCharacterAnimation(makeInput())).toBe('run');

        player.vx = 300;
        expect(player._selectCharacterAnimation(makeInput({ left: true }))).toBe('skid');

        player.isGrounded = false;
        player.vy = -20;
        expect(player._selectCharacterAnimation(makeInput())).toBe('jump');

        player.vy = 20;
        expect(player._selectCharacterAnimation(makeInput())).toBe('fall');
    });

    it('uses the shoot animation while a Chiris projectile is firing', () => {
        const player = makePlayer();
        player.setSkin(SKINS.CHIRIS);
        player.power = 'fire';
        player.tryShoot();

        expect(player.projectiles).toHaveLength(1);
        expect(player.shootVisualTimer).toBe(SKINS.CHIRIS.sprite.shootDuration);
        expect(player._selectCharacterAnimation(makeInput())).toBe('shoot');
    });

    it('falls back to procedural marble drawing until sprite images are loaded', () => {
        const player = makePlayer();
        player.setSkin(SKINS.CHIRIS);
        const { ctx } = createMockCanvas();

        player.draw(ctx, { x: 0, y: 0 });

        expect(ctx.called('arc')).toBe(true);
    });

    it('stomps enemies when the previous frame bottom was above the enemy', () => {
        const player = makePlayer();
        const enemy = makeEnemy();
        player.y = 130;

        const result = player._collideWithEnemy(enemy, 100, 0.05, 600);

        expect(result).toBe('STOMP');
        expect(enemy.isDead).toBe(true);
        expect(player.score).toBe(100);
    });

    it('keeps the original permissive center-position stomp tolerance', () => {
        const player = makePlayer();
        const enemy = makeEnemy();
        player.y = 129;

        const result = player._collideWithEnemy(enemy, 100, 0.016, 10);

        expect(result).toBe('STOMP');
        expect(enemy.isDead).toBe(true);
    });

    it('ignores residual enemy overlap during post-stomp grace', () => {
        const player = makePlayer();
        const enemy = makeEnemy();
        player.y = 135;
        player.enemyStompGrace = 0.1;

        const result = player._collideWithEnemy(enemy, 100, 0.016, -100);

        expect(result).toBe('IGNORE');
        expect(enemy.isDead).toBe(false);
    });
});

describe('Chiris menu option', () => {
    it('adds Chiris as a selectable character', () => {
        const onStart = vi.fn();
        const menu = new Menu(800, 600, onStart, null);
        const chiris = menu.options.find(option => option.skin === SKINS.CHIRIS);

        expect(chiris).toBeTruthy();
        expect(chiris.skin.sprite.previewSpriteKey).toBe('playerChirisMenu');

        menu.checkClick(chiris.x, chiris.y);
        expect(onStart).toHaveBeenCalledWith(SKINS.CHIRIS);
    });
});
