// Synthesized 8-bit style audio. No assets required — all generated via Web Audio API.

export class AudioManager {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.sfxGain = null;
        this.musicGain = null;
        this.musicTimer = null;
        this.musicStep = 0;
        this.musicTheme = 'hill';
    }

    ensureContext() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.35;
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.12;
        this.musicGain.connect(this.ctx.destination);
    }

    resume() {
        this.ensureContext();
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) this.stopMusic();
        return this.enabled;
    }

    beep(freq, duration, { type = 'square', volume = 1, slideTo = null, attack = 0.005, release = 0.05 } = {}) {
        if (!this.enabled) return;
        this.ensureContext();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + duration + release + 0.05);
    }

    noise(duration, { volume = 0.3, filterFreq = 1200 } = {}) {
        if (!this.enabled) return;
        this.ensureContext();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = filterFreq;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        src.start(now);
        src.stop(now + duration);
    }

    play(sound) {
        switch (sound) {
            case 'jump':          this.beep(520, 0.08, { type: 'square', slideTo: 820, volume: 0.6 }); break;
            case 'double_jump':   this.beep(700, 0.09, { type: 'triangle', slideTo: 1200, volume: 0.5 }); break;
            case 'coin':          this.beep(988, 0.05, { type: 'square', volume: 0.4 }); setTimeout(() => this.beep(1318, 0.08, { type: 'square', volume: 0.4 }), 60); break;
            case 'powerup':       this.beep(523, 0.08, { type: 'square', volume: 0.5 }); setTimeout(() => this.beep(659, 0.08, { type: 'square', volume: 0.5 }), 80); setTimeout(() => this.beep(784, 0.12, { type: 'square', volume: 0.5 }), 160); break;
            case 'enemy_death':   this.beep(300, 0.1, { type: 'square', slideTo: 120, volume: 0.5 }); this.noise(0.12, { volume: 0.2 }); break;
            case 'hurt':          this.beep(200, 0.25, { type: 'sawtooth', slideTo: 80, volume: 0.5 }); break;
            case 'boss_hit':      this.beep(180, 0.15, { type: 'sawtooth', slideTo: 90, volume: 0.6 }); this.noise(0.15, { volume: 0.3, filterFreq: 800 }); break;
            case 'boss_defeated': this.beep(220, 0.3, { type: 'sawtooth', slideTo: 880, volume: 0.6 }); this.noise(0.5, { volume: 0.35, filterFreq: 2000 }); break;
            case 'checkpoint':    this.beep(659, 0.08, { type: 'triangle' }); setTimeout(() => this.beep(880, 0.12, { type: 'triangle' }), 80); break;
            case 'goal':          this.beep(523, 0.12); setTimeout(() => this.beep(659, 0.12), 120); setTimeout(() => this.beep(784, 0.12), 240); setTimeout(() => this.beep(1047, 0.3), 360); break;
            case 'spring':        this.beep(300, 0.1, { type: 'square', slideTo: 900, volume: 0.5 }); break;
            case 'boost':         this.noise(0.15, { volume: 0.25, filterFreq: 2500 }); break;
            case 'shoot':         this.beep(700, 0.05, { type: 'square', slideTo: 1100, volume: 0.35 }); break;
        }
    }

    // Very simple procedural "chip-tune" — different notes per level theme.
    playMusic(theme = 'hill') {
        if (!this.enabled) return;
        this.ensureContext();
        if (!this.ctx) return;
        this.stopMusic();
        this.musicTheme = theme;
        this.musicStep = 0;
        const themes = {
            hill:   [262, 330, 392, 523, 392, 330, 262, 330, 392, 523, 659, 523, 392, 330, 262, 196],
            speed:  [196, 247, 294, 392, 494, 392, 294, 247, 196, 247, 294, 392, 494, 587, 494, 392],
            kaizo:  [220, 277, 330, 440, 330, 277, 220, 165, 220, 277, 330, 440, 554, 440, 330, 220],
            neon:   [233, 311, 466, 311, 415, 311, 466, 622, 466, 415, 311, 233, 311, 415, 466, 622],
        };
        const notes = themes[theme] || themes.hill;
        const bpm = theme === 'speed' ? 160 : theme === 'kaizo' ? 120 : theme === 'neon' ? 145 : 130;
        const stepMs = 60000 / bpm / 2;

        const tick = () => {
            if (!this.enabled) return;
            if (typeof document !== 'undefined' && document.hidden) return;
            if (!this.ctx || this.ctx.state === 'suspended') return;
            const freq = notes[this.musicStep % notes.length];
            // Play a soft bleep through musicGain (shared with musicGain volume)
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.8, now + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.9);
            osc.connect(gain);
            gain.connect(this.musicGain);
            osc.start(now);
            osc.stop(now + stepMs / 1000);
            this.musicStep++;
        };
        tick();
        this.musicTimer = setInterval(tick, stepMs);
    }

    pauseMusic() {
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
    }

    resumeMusic(theme = this.musicTheme) {
        if (!this.enabled) return;
        this.playMusic(theme);
    }

    stopMusic() {
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
    }
}

// Singleton for easy access across entities.
export const audio = new AudioManager();
