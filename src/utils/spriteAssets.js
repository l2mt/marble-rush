import { SPRITE_IMAGES } from './constants.js';

const spriteCache = new Map();

export function getSprite(key) {
    if (!SPRITE_IMAGES[key] || typeof Image === 'undefined') return null;
    if (!spriteCache.has(key)) {
        const image = new Image();
        image.src = SPRITE_IMAGES[key];
        spriteCache.set(key, image);
    }
    return spriteCache.get(key);
}

export function drawSprite(ctx, key, x, y, width, height, options = {}) {
    const image = getSprite(key);
    if (!image || !image.complete || image.naturalWidth === 0) return false;

    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const drawX = x + (width - drawWidth) / 2;
    const drawY = y + height - drawHeight;

    ctx.save();
    if (options.alpha != null) ctx.globalAlpha = options.alpha;
    if (options.flipX) {
        ctx.translate(drawX + drawWidth / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(image, -drawWidth / 2, drawY, drawWidth, drawHeight);
    } else {
        ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
    }
    ctx.restore();
    return true;
}
