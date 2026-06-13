// Manages timed transitions between game states (e.g., post-boss delay,
// death respawn delay, win screen delay). Decoupled from Game.js so it
// can be tested in isolation.

export class TransitionManager {
    constructor() {
        this.active = false;
        this.type = null;
        this.timer = 0;
    }

    /** Start a transition that will complete after `seconds`. */
    start(type, seconds) {
        this.active = true;
        this.type = type;
        this.timer = seconds;
    }

    /** Advance the timer by dt. Returns true when the transition completed this frame. */
    update(dt) {
        if (!this.active) return false;
        this.timer -= dt;
        if (this.timer <= 0) {
            this.active = false;
            this.type = null;
            return true;
        }
        return false;
    }

    /** Cancel any active transition. */
    cancel() {
        this.active = false;
        this.type = null;
        this.timer = 0;
    }

    isActive() {
        return this.active;
    }
}
