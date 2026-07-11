import { BACKGROUND_IMAGES, VISUAL_THEMES } from '../utils/constants.js';

export class Background {
    constructor(width, height) {
        this.width = width; this.height = height;
        this.theme = VISUAL_THEMES.hill;
        this.themeKey = 'hill';
        this.images = this.loadImages();
        this.clouds = [];
        for (let i = 0; i < 10; i++) {
            this.clouds.push({
                x: Math.random() * width * 2,
                y: Math.random() * height * 0.5,
                speed: Math.random() * 10 + 5,
                size: Math.random() * 0.5 + 0.5
            });
        }
    }
    setTheme(themeKey = 'hill') {
        this.themeKey = VISUAL_THEMES[themeKey] ? themeKey : 'hill';
        this.theme = VISUAL_THEMES[this.themeKey];
    }
    loadImages() {
        if (typeof Image === 'undefined') return {};
        return Object.fromEntries(Object.entries(BACKGROUND_IMAGES).map(([key, src]) => {
            const image = new Image();
            image.src = src;
            return [key, image];
        }));
    }
    update(dt) {
        this.clouds.forEach(c => {
            c.x -= c.speed * dt;
            if (c.x < -100) c.x = this.width * 2; // Loop
        });
    }
    draw(ctx, camera) {
        const theme = this.theme;
        const image = this.images[this.themeKey];
        if (image && image.complete && image.naturalWidth > 0) {
            this.drawRasterBackground(ctx, camera, image, theme);
            return;
        }

        // Sky Gradient
        const grad = ctx.createLinearGradient(0, 0, 0, this.height);
        grad.addColorStop(0, theme.skyTop); grad.addColorStop(1, theme.skyBottom);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, this.width, this.height);

        this.drawLevelSignature(ctx, camera, theme);

        // Parallax Clouds / light bands
        ctx.fillStyle = theme.cloud;
        this.clouds.forEach(c => {
            const parallaxX = c.x - camera.x * 0.2; // Move slower than camera
            // Simple cloud shape
            ctx.beginPath();
            ctx.arc(parallaxX, c.y, 30 * c.size, 0, Math.PI * 2);
            ctx.arc(parallaxX + 25 * c.size, c.y - 10 * c.size, 35 * c.size, 0, Math.PI * 2);
            ctx.arc(parallaxX + 50 * c.size, c.y, 30 * c.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Distant parallax terrain
        ctx.fillStyle = theme.far;
        this.drawRidge(ctx, camera, 0.05, this.height - 210, 170, 260);
        ctx.fillStyle = theme.mid;
        this.drawRidge(ctx, camera, 0.1, this.height - 150, 120, 220);
        ctx.fillStyle = theme.near;
        this.drawRidge(ctx, camera, 0.16, this.height - 90, 70, 180);
    }

    drawRasterBackground(ctx, camera, image, theme) {
        const parallax = 0.045;
        const scale = Math.max(this.height / image.naturalHeight, (this.width * 1.3) / image.naturalWidth);
        const drawWidth = image.naturalWidth * scale;
        const drawHeight = image.naturalHeight * scale;
        const excess = Math.max(0, drawWidth - this.width);
        const x = -((camera.x * parallax) % Math.max(1, excess || drawWidth));
        const y = (this.height - drawHeight) * 0.5;

        ctx.drawImage(image, x, y, drawWidth, drawHeight);
        if (x > -excess) ctx.drawImage(image, x + drawWidth, y, drawWidth, drawHeight);
        if (x < 0) ctx.drawImage(image, x - drawWidth, y, drawWidth, drawHeight);

        const shade = ctx.createLinearGradient(0, 0, 0, this.height);
        shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
        shade.addColorStop(0.58, 'rgba(0, 0, 0, 0.05)');
        shade.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.globalAlpha = 0.18;
        ctx.fillStyle = theme.near;
        this.drawRidge(ctx, camera, 0.12, this.height - 50, 42, 210);
        ctx.globalAlpha = 1;
    }

    drawRidge(ctx, camera, speed, baseY, variance, step) {
        ctx.beginPath();
        ctx.moveTo(0, this.height);
        for (let i = -1; i <= 8; i++) {
            const x = (i * step) - (camera.x * speed) % step;
            const y = baseY - (i % 2 === 0 ? variance : variance * 0.45);
            ctx.lineTo(x, y);
        }
        ctx.lineTo(this.width, this.height);
        ctx.fill();
    }

    drawLevelSignature(ctx, camera, theme) {
        if (this.themeKey === 'speed') {
            ctx.strokeStyle = theme.accent;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 3;
            for (let i = 0; i < 9; i++) {
                const y = 90 + i * 42;
                const offset = (camera.x * (0.08 + i * 0.01)) % 180;
                ctx.beginPath();
                ctx.moveTo(-180 + offset, y);
                ctx.lineTo(this.width + offset, y + 70);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        } else if (this.themeKey === 'kaizo') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            const m = this.width + 120;
            for (let i = 0; i < 8; i++) {
                const x = (((i * 160) - camera.x * 0.07) % m + m) % m;
                ctx.fillRect(x, 80 + (i % 3) * 45, 70, 14);
                ctx.fillRect(x + 16, 94 + (i % 3) * 45, 38, 10);
            }
        } else if (this.themeKey === 'neon') {
            for (let i = 0; i < 7; i++) {
                const x = i * 145 - (camera.x * 0.12) % 145;
                const h = 120 + (i % 4) * 44;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(39, 230, 255, 0.18)' : 'rgba(255, 42, 195, 0.16)';
                ctx.fillRect(x, this.height - h - 120, 90, h);
                ctx.fillStyle = theme.accent;
                for (let w = 0; w < 4; w++) ctx.fillRect(x + 14 + w * 18, this.height - h - 95, 6, 12);
            }
        }
    }
}
