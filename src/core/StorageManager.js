const STORAGE_KEY = 'marble_rush_highscores_v1';
const NAME_KEY = 'marble_rush_player_name_v1';
const MAX_NAME_LENGTH = 16;

function getDefaultStorage() {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage;
    } catch (_err) {
        return null;
    }
}

export class StorageManager {
    constructor(storage = getDefaultStorage()) {
        this.storage = storage;
    }

    getHighScores() {
        if (!this.storage) return [];
        try {
            const raw = this.storage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed)
                ? parsed.filter(e => e && typeof e.level === 'string' && typeof e.score === 'number')
                : [];
        } catch (err) {
            console.warn('StorageManager: failed to read scores', err);
            return [];
        }
    }

    getPlayerName() {
        if (!this.storage) return '';
        try {
            return this.storage.getItem(NAME_KEY) || '';
        } catch (err) {
            return '';
        }
    }

    setPlayerName(name) {
        if (!this.storage) return;
        const clean = String(name || '').slice(0, MAX_NAME_LENGTH);
        try {
            this.storage.setItem(NAME_KEY, clean);
        } catch (err) {
            console.warn('StorageManager: failed to save player name', err);
        }
    }

    saveScore(level, score, name = null) {
        if (!this.storage || level == null || score == null) return;
        const trimmed = name && String(name).trim().slice(0, MAX_NAME_LENGTH);
        const entry = { level, score, name: trimmed || null, ts: Date.now() };
        const scores = this.getHighScores()
            .concat(entry)
            .sort((a, b) => {
                if (b.score === a.score) return a.ts - b.ts;
                return b.score - a.score;
            })
            .slice(0, 5);
        try {
            this.storage.setItem(STORAGE_KEY, JSON.stringify(scores));
        } catch (err) {
            console.warn('StorageManager: failed to save score', err);
        }
    }
}
