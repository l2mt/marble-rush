// Test double for AudioManager. Implements the same public interface
// so entities can be tested in isolation without Web Audio API.

export class NullAudio {
    play(_sound) {}
    toggle() { return false; }
    resume() {}
    stopMusic() {}
    pauseMusic() {}
    resumeMusic(_theme) {}
    playMusic(_theme) {}
}
