import { beforeEach, describe, expect, it } from 'vitest';
import { createMockCanvas } from './setup.js';
import { Hud } from '../core/Hud.js';
import { UI_COLORS } from '../utils/constants.js';

describe('Hud', () => {
    let ctx;
    let hud;

    beforeEach(() => {
        ({ ctx } = createMockCanvas(800, 600));
        hud = new Hud(800, 600);
    });

    it('draws level name with stroke and fill text', () => {
        hud.drawLevelName(ctx, 'Green Hill');
        expect(ctx.callsOf('strokeText')[0].args[0]).toBe('Green Hill');
        expect(ctx.callsOf('fillText')[0].args[0]).toBe('Green Hill');
    });

    it('draws one heart per max life and highlights only filled hearts', () => {
        hud.drawLives(ctx, 1, 20, 45);
        expect(ctx.callsOf('save')).toHaveLength(3);
        const highlights = ctx.calls.filter(call => call.method === 'arc' && call.state.fillStyle === 'rgba(255, 255, 255, 0.5)');
        expect(highlights).toHaveLength(1);
    });

    it('draws boss bar with color threshold and labels', () => {
        hud.drawBossBar(ctx, { name: 'Crusher', health: 2, maxHealth: 3 });
        expect(ctx.calls.some(call => call.method === 'fillRect' && call.state.fillStyle === UI_COLORS.success)).toBe(true);
        const labels = ctx.callsOf('fillText').map(call => call.args[0]);
        expect(labels).toContain('Crusher');
        expect(labels).toContain('2/3');
    });

    it('does not draw boss bar for missing or defeated boss', () => {
        hud.drawBossBar(ctx, null);
        hud.drawBossBar(ctx, { health: 0, maxHealth: 3 });
        expect(ctx.calls).toHaveLength(0);
    });

    it('draws fading life flash while active', () => {
        hud.drawLifeFlash(ctx, 1000, 1500);
        const text = ctx.callsOf('fillText').find(call => call.args[0] === '+1 LIFE!');
        expect(text).toBeTruthy();
        expect(text.state.globalAlpha).toBeCloseTo(0.75);
    });

    it('skips expired life flash', () => {
        hud.drawLifeFlash(ctx, 1000, 3000);
        expect(ctx.callsOf('fillText')).toHaveLength(0);
    });
});
