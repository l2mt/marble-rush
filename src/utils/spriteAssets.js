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

    return drawImageSection(ctx, image, 0, 0, image.naturalWidth, image.naturalHeight, x, y, width, height, options);
}

export function drawSpriteFrame(ctx, key, col, row, frameWidth, frameHeight, x, y, width, height, options = {}) {
    const image = getSprite(key);
    if (!image || !image.complete || image.naturalWidth === 0) return false;

    return drawImageSection(
        ctx,
        image,
        col * frameWidth,
        row * frameHeight,
        frameWidth,
        frameHeight,
        x,
        y,
        width,
        height,
        options
    );
}

function drawImageSection(ctx, image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height, options = {}) {
    const scale = Math.min(width / sourceWidth, height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    const drawX = x + (width - drawWidth) / 2;
    const drawY = y + height - drawHeight;

    ctx.save();
    if (options.alpha != null) ctx.globalAlpha = options.alpha;
    if (options.flipX) {
        ctx.translate(drawX + drawWidth / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, -drawWidth / 2, drawY, drawWidth, drawHeight);
    } else {
        ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, drawX, drawY, drawWidth, drawHeight);
    }
    ctx.restore();
    return true;
}
