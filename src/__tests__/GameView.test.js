import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupGameDOM } from './setup.js';
import { GameView } from '../core/GameView.js';

describe('GameView', () => {
    let dom;
    let storage;
    let view;

    beforeEach(() => {
        dom = setupGameDOM();
        storage = {
            getPlayerName: vi.fn(() => 'Ada'),
            setPlayerName: vi.fn()
        };
        view = new GameView(storage);
    });

    it('hydrates the player name from storage', () => {
        expect(dom.nameInput.value).toBe('Ada');
    });

    it('persists name input changes', () => {
        dom.nameInput.value = 'Grace';
        dom.nameInput.dispatchEvent(new Event('input'));
        expect(storage.setPlayerName).toHaveBeenCalledWith('Grace');
    });

    it('toggles name field and overlay visibility', () => {
        view.setNameFieldVisible(true);
        expect(dom.nameField.classList.contains('visible')).toBe(true);
        view.setNameFieldVisible(false);
        expect(dom.nameField.classList.contains('visible')).toBe(false);

        view.setOverlayVisible(true);
        expect(dom.overlay.style.display).toBe('block');
        view.setOverlayVisible(false);
        expect(dom.overlay.style.display).toBe('none');
    });

    it('updates score/time DOM values', () => {
        view.updateDomScoreboard(1234, 56.789);
        expect(dom.scoreVal.innerText).toBe('1234');
        expect(dom.timeVal.innerText).toBe('56.79');
    });

    it('returns and persists current player name from the DOM', () => {
        dom.nameInput.value = 'Linus';
        expect(view.currentPlayerName()).toBe('Linus');
        expect(storage.setPlayerName).toHaveBeenCalledWith('Linus');
    });
});
