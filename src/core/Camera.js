export class Camera {
    constructor(width, height) { this.width = width; this.height = height; this.x = 0; this.y = 0; }
    update(p, lw, lh, dt = 1 / 60) {
        // Lag camera slightly for smoother feel
        const targetX = p.x - this.width * 0.3; // Keep player on left side like Mario/Sonic
        const targetY = p.y - this.height * 0.6;
        const k = 1 - Math.pow(0.9, dt * 60);
        this.x += (targetX - this.x) * k;
        this.y += (targetY - this.y) * k;
        this.clampToLevel(lw, lh);
    }

    clampToLevel(lw, lh) {
        const maxX = Math.max(0, lw - this.width);
        const maxY = Math.max(0, lh - this.height);
        this.x = Math.max(0, Math.min(this.x, maxX));
        this.y = Math.max(0, Math.min(this.y, maxY));
    }
}
