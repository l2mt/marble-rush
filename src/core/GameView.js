export class GameView {
    constructor(storage) {
        this.storage = storage;
        this.nameField = document.getElementById('nameField');
        this.nameInput = document.getElementById('playerName');
        this.overlay = document.getElementById('uiOverlay');
        this.scoreVal = document.getElementById('scoreVal');
        this.timeVal = document.getElementById('timeVal');
        this._persistName = null;

        this.setupNamePersistence();
    }

    setupNamePersistence() {
        if (!this.nameInput) return;

        this.nameInput.value = this.storage?.getPlayerName() || '';
        this._persistName = () => {
            if (this.storage) this.storage.setPlayerName(this.nameInput.value);
        };

        this.nameInput.addEventListener('input', this._persistName);
        this.nameInput.addEventListener('change', this._persistName);
        this.nameInput.addEventListener('blur', this._persistName);
    }

    destroy() {
        if (!this.nameInput || !this._persistName) return;
        this.nameInput.removeEventListener('input', this._persistName);
        this.nameInput.removeEventListener('change', this._persistName);
        this.nameInput.removeEventListener('blur', this._persistName);
        this._persistName = null;
    }

    blurNameInput() {
        if (this.nameInput) this.nameInput.blur();
    }

    isTypingName() {
        return document.activeElement === this.nameInput;
    }

    setNameFieldVisible(visible) {
        if (!this.nameField) return;
        this.nameField.classList.toggle('visible', !!visible);
    }

    setOverlayVisible(visible) {
        if (!this.overlay) return;
        this.overlay.style.display = visible ? 'block' : 'none';
    }

    updateDomScoreboard(score, time) {
        if (this.scoreVal) this.scoreVal.innerText = String(score);
        if (this.timeVal) this.timeVal.innerText = time.toFixed(2);
    }

    updateHud(score, time) {
        this.updateDomScoreboard(score, time);
    }

    currentPlayerName() {
        const fromDom = this.nameInput ? this.nameInput.value.trim() : '';
        if (fromDom) {
            if (this.storage) this.storage.setPlayerName(fromDom);
            return fromDom;
        }
        return this.storage ? this.storage.getPlayerName() : '';
    }
}
