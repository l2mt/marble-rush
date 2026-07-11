export class Input {
    constructor() {
        this.keys = {
            left: false,
            right: false,
            pauseHeld: false,
            fireHeld: false,
            jumpHeld: false,
            menuHeld: false,
            menuLeftHeld: false,
            menuRightHeld: false,
            menuConfirmHeld: false
        };
        this.jumpPress = false;
        this.pausePress = false;
        this.firePress = false;
        this.menuPress = false;
        this.menuLeftPress = false;
        this.menuRightPress = false;
        this.menuConfirmPress = false;

        this._onKeyDown = (e) => {
            if (this.isEditableTarget(e.target)) return;
            if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
                this.keys.left = true;
                if (e.key === 'ArrowLeft' && !this.keys.menuLeftHeld) {
                    this.menuLeftPress = true;
                    this.keys.menuLeftHeld = true;
                }
            }
            if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
                this.keys.right = true;
                if (e.key === 'ArrowRight' && !this.keys.menuRightHeld) {
                    this.menuRightPress = true;
                    this.keys.menuRightHeld = true;
                }
            }
            if ((e.key === ' ' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') && !this.keys.jumpHeld) {
                this.jumpPress = true;
                this.keys.jumpHeld = true;
            }
            if ((e.key === 'f' || e.key === 'F') && !this.keys.fireHeld) {
                this.firePress = true;
                this.keys.fireHeld = true;
            }
            if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !this.keys.pauseHeld) {
                this.pausePress = true;
                this.keys.pauseHeld = true;
            }
            if ((e.key === 'm' || e.key === 'M') && !this.keys.menuHeld) {
                this.menuPress = true;
                this.keys.menuHeld = true;
            }
            if (e.key === 'Enter' && !this.keys.menuConfirmHeld) {
                this.menuConfirmPress = true;
                this.keys.menuConfirmHeld = true;
            }
        };

        this._onKeyUp = (e) => {
            if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this.keys.left = false;
            if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this.keys.right = false;
            if (e.key === 'ArrowLeft') this.keys.menuLeftHeld = false;
            if (e.key === 'ArrowRight') this.keys.menuRightHeld = false;
            if (e.key === 'Enter') this.keys.menuConfirmHeld = false;
            if (e.key === ' ' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') this.keys.jumpHeld = false;
            if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') this.keys.pauseHeld = false;
            if (e.key === 'f' || e.key === 'F') this.keys.fireHeld = false;
            if (e.key === 'm' || e.key === 'M') this.keys.menuHeld = false;
        };

        this._clearState = () => {
            Object.keys(this.keys).forEach(key => { this.keys[key] = false; });
            this.clearBuffers();
        };

        this._onVisibilityChange = () => {
            if (document.hidden) this._clearState();
        };

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('blur', this._clearState);
        document.addEventListener('visibilitychange', this._onVisibilityChange);
    }

    destroy() {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
        window.removeEventListener('blur', this._clearState);
        document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
    consumeJumpPress() { if (this.jumpPress) { this.jumpPress = false; return true; } return false; }
    consumePausePress() { if (this.pausePress) { this.pausePress = false; return true; } return false; }
    consumeFirePress() { if (this.firePress) { this.firePress = false; return true; } return false; }
    consumeMenuPress() { if (this.menuPress) { this.menuPress = false; return true; } return false; }
    consumeMenuLeftPress() { if (this.menuLeftPress) { this.menuLeftPress = false; return true; } return false; }
    consumeMenuRightPress() { if (this.menuRightPress) { this.menuRightPress = false; return true; } return false; }
    consumeMenuConfirmPress() { if (this.menuConfirmPress) { this.menuConfirmPress = false; return true; } return false; }
    clearBuffers() {
        this.jumpPress = false;
        this.firePress = false;
        this.pausePress = false;
        this.menuPress = false;
        this.menuLeftPress = false;
        this.menuRightPress = false;
        this.menuConfirmPress = false;
    }

    isEditableTarget(target) {
        if (!target) return false;
        const tag = target.tagName;
        return target.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    }
}
