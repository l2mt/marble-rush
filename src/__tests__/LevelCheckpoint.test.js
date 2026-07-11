import { describe, expect, it, vi } from 'vitest';
import { Level } from '../levels/Level.js';
import { LEVELS } from '../levels/levelData.js';
import { TILE_MAP, TILE_SIZE } from '../utils/constants.js';

describe('level checkpoints', () => {
    for (const config of LEVELS.slice(0, 3)) {
        it(`${config.name} places its checkpoint before the boss on solid ground`, () => {
            const level = new Level(config);
            const [checkpoint] = level.checkpoints;

            expect(checkpoint).toBeTruthy();
            expect(level.boss).toBeTruthy();
            expect(checkpoint.x).toBeLessThan(level.boss.x);
            expect(checkpoint.x + TILE_SIZE / 2).toBeLessThan(level.goalX);

            const support = level.getTileAt(
                checkpoint.x + TILE_SIZE / 2,
                checkpoint.y + TILE_SIZE + 1
            );
            expect(support.type).toBe(TILE_MAP['#']);
        });
    }

    it('normalizes rows that only differ by trailing spaces without warning', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            const level = new Level({
                name: 'Trailing whitespace',
                data: [
                    'S G   ',
                    '     ',
                    '### '
                ]
            });

            expect(level.cols).toBe(4);
            expect(warn).not.toHaveBeenCalled();
        } finally {
            warn.mockRestore();
        }
    });
});
