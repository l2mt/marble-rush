export class Input {
    constructor() {
        this.keys = { left: false, right: false, pauseHeld: false, fireHeld: false };
        this.jumpPress = false; this.pausePress = false; this.firePress = false;

        window.addEventListener('keydown', e => {
            if (e.key === 'a' || e.key === 'ArrowLeft') this.keys.left = true;
            if (e.key === 'd' || e.key === 'ArrowRight') this.keys.right = true;
            if (e.key === ' ' || e.key === 'w') this.jumpPress = true;
            if ((e.key === 'f' || e.key === 'F') && !this.keys.fireHeld) {
                this.firePress = true;
                this.keys.fireHeld = true;
            }

            if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !this.keys.pauseHeld) {
                this.pausePress = true;
                this.keys.pauseHeld = true;
            }
        });
        window.addEventListener('keyup', e => {
            if (e.key === 'a' || e.key === 'ArrowLeft') this.keys.left = false;
            if (e.key === 'd' || e.key === 'ArrowRight') this.keys.right = false;
            if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') this.keys.pauseHeld = false;
            if (e.key === 'f' || e.key === 'F') this.keys.fireHeld = false;
        });
    }
    consumeJumpPress() { if (this.jumpPress) { this.jumpPress = false; return true; } return false; }
    consumePausePress() { if (this.pausePress) { this.pausePress = false; return true; } return false; }
    consumeFirePress() { if (this.firePress) { this.firePress = false; return true; } return false; }
}
