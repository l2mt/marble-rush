const STORAGE_KEY = 'marble_rush_highscores_v1';

export class StorageManager {
    constructor(storage = (typeof window !== 'undefined' ? window.localStorage : null)) {
        this.storage = storage;
    }

    getHighScores() {
        if (!this.storage) return [];
        try {
            const raw = this.storage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn('StorageManager: failed to read scores', err);
            return [];
        }
    }

    saveScore(level, score) {
        if (!this.storage || level == null || score == null) return;
        const entry = { level, score, ts: Date.now() };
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
