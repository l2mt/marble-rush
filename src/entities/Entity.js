// Base class for all game entities. Provides a common contract for
// update(dt, ctx) and draw(ctx, camera) so Level.js can iterate
// polymorphically without if/else chains per entity type.

export class Entity {
    constructor(x, y, width = 0, height = 0) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.active = true;
    }

    /** @param {number} dt Delta time in seconds */
    /** @param {object} ctx Context with { level, player, particles, camera } (subset per entity needs) */
    update(dt, ctx) {}

    /** @param {CanvasRenderingContext2D} ctx */
    /** @param {Camera} camera */
    draw(ctx, camera) {}
}
