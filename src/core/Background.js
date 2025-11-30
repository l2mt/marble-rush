import { COLORS } from '../utils/constants.js';

export class Background {
    constructor(width, height) {
        this.width = width; this.height = height;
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
    update(dt) {
        this.clouds.forEach(c => {
            c.x -= c.speed * dt;
            if (c.x < -100) c.x = this.width * 2; // Loop
        });
    }
    draw(ctx, camera) {
        // Sky Gradient
        const grad = ctx.createLinearGradient(0, 0, 0, this.height);
        grad.addColorStop(0, COLORS.skyTop); grad.addColorStop(1, COLORS.skyBottom);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, this.width, this.height);

        // Parallax Clouds
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.clouds.forEach(c => {
            const parallaxX = c.x - camera.x * 0.2; // Move slower than camera
            // Simple cloud shape
            ctx.beginPath();
            ctx.arc(parallaxX, c.y, 30 * c.size, 0, Math.PI * 2);
            ctx.arc(parallaxX + 25 * c.size, c.y - 10 * c.size, 35 * c.size, 0, Math.PI * 2);
            ctx.arc(parallaxX + 50 * c.size, c.y, 30 * c.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Distant Mountains
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.moveTo(0, this.height);
        for (let i = 0; i <= 10; i++) {
            const x = (i * 200) - (camera.x * 0.1);
            ctx.lineTo(x, this.height - 150 - (i % 2 == 0 ? 50 : 0));
        }
        ctx.lineTo(this.width, this.height);
        ctx.fill();
    }
}
