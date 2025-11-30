export class Camera {
    constructor(width, height) { this.width = width; this.height = height; this.x = 0; this.y = 0; }
    update(p, lw, lh) {
        // Lag camera slightly for smoother feel
        const targetX = p.x - this.width * 0.3; // Keep player on left side like Mario/Sonic
        const targetY = p.y - this.height * 0.6;
        this.x += (targetX - this.x) * 0.1;
        this.y += (targetY - this.y) * 0.1;
        this.x = Math.max(0, Math.min(this.x, lw - this.width));
        this.y = Math.max(0, Math.min(this.y, lh - this.height));
    }
}
