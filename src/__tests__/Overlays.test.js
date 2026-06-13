import { beforeEach, describe, expect, it } from 'vitest';
import { createMockCanvas } from './setup.js';
import { Overlays } from '../core/Overlays.js';
import { UI_COLORS } from '../utils/constants.js';

describe('Overlays', () => {
    let ctx;
    let overlays;

    beforeEach(() => {
        ({ ctx } = createMockCanvas(800, 600));
        overlays = new Overlays(800, 600);
    });

    it('draws pause overlay and instructions', () => {
        overlays.drawPause(ctx);
        const texts = ctx.callsOf('fillText').map(call => call.args[0]);
        expect(texts).toContain('PAUSED');
        expect(texts.some(text => text.includes('P to resume'))).toBe(true);
        expect(ctx.textAlign).toBe('left');
    });

    it('draws game over overlay with score and level', () => {
        overlays.drawGameOver(ctx, { score: 900 }, { name: 'Neon Skyline' });
        const texts = ctx.callsOf('fillText').map(call => call.args[0]);
        expect(texts).toContain('GAME OVER');
        expect(texts).toContain('Score: 900');
        expect(texts).toContain('Reached: Neon Skyline');
        expect(ctx.calls.some(call => call.state.fillStyle === UI_COLORS.gameOver)).toBe(true);
    });

    it('draws win overlay with final score and time', () => {
        overlays.drawWin(ctx, { score: 5000 }, 12.345);
        const texts = ctx.callsOf('fillText').map(call => call.args[0]);
        expect(texts).toContain('YOU WIN!');
        expect(texts).toContain('Final score: 5000');
        expect(texts).toContain('Time: 12.35s');
        expect(texts).toContain('Thanks for playing Marble Rush.');
        expect(ctx.calls.some(call => call.state.fillStyle === UI_COLORS.win)).toBe(true);
    });
});
