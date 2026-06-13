import { TILE_SIZE } from '../utils/constants.js';
import { audio as defaultAudio } from '../core/Audio.js';
import { Entity } from './Entity.js';

export class Checkpoint extends Entity {
    constructor(x, y, audioParam = null) {
        super(x, y, TILE_SIZE, TILE_SIZE);
        this.audio = audioParam || defaultAudio;
        this.activated = false;
        this.animationTimer = 0;
        this.glowIntensity = 0;
    }

    update(dt, _ctx) {
        this.animationTimer += dt * 3; // Animation speed
        this.glowIntensity = (Math.sin(this.animationTimer) + 1) * 0.5; // 0 to 1
    }

    checkActivation(playerX, playerY, particles) {
        if (this.activated) return false;

        // Check if player is close enough
        const dx = playerX - (this.x + TILE_SIZE / 2);
        const dy = playerY - (this.y + TILE_SIZE / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 50) { // Activation radius
            this.activated = true;

            // Visual feedback
            if (particles) {
                particles.emit(this.x + TILE_SIZE/2, this.y + TILE_SIZE/2, 'sparkle', 15);
            }
            this.audio.play('checkpoint');

            return { x: this.x + TILE_SIZE/2, y: this.y + TILE_SIZE/2 }; // Return checkpoint position
        }

        return false;
    }

    draw(ctx, camera, theme = null) {
        const sx = this.x - camera.x;
        const sy = this.y - camera.y;
        const activeColor = theme ? theme.checkpoint : '#FFD700';
        const idleColor = theme ? theme.checkpointIdle : '#4169E1';
        const poleColor = theme ? theme.platformDark : '#8B4513';

        if (this.activated) {
            // Activated checkpoint - golden flag
            ctx.fillStyle = activeColor;
            ctx.fillRect(sx + 10, sy, 20, 40);

            // Flag pole
            ctx.fillStyle = poleColor;
            ctx.fillRect(sx + 18, sy, 4, 40);

            // Check mark
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(sx + 12, sy + 15);
            ctx.lineTo(sx + 18, sy + 25);
            ctx.lineTo(sx + 28, sy + 10);
            ctx.stroke();

        } else {
            // Inactive checkpoint - blue flag with glow
            // Glow effect
            const glowAlpha = this.glowIntensity * 0.3;
            ctx.fillStyle = `rgba(0, 191, 255, ${glowAlpha})`; // Deep sky blue
            ctx.beginPath();
            ctx.arc(sx + TILE_SIZE/2, sy + TILE_SIZE/2, 25, 0, Math.PI * 2);
            ctx.fill();

            // Flag
            ctx.fillStyle = idleColor;
            ctx.fillRect(sx + 10, sy, 20, 30);

            // Pole
            ctx.fillStyle = poleColor;
            ctx.fillRect(sx + 18, sy, 4, 40);

            // Pulsing indicator
            const pulseSize = 5 + this.glowIntensity * 3;
            ctx.fillStyle = `rgba(255, 255, 0, ${this.glowIntensity})`;
            ctx.beginPath();
            ctx.arc(sx + TILE_SIZE/2, sy + 10, pulseSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
