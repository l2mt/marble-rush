import './style.css';
import { Game } from './core/Game.js';

window.onload = () => {
    const canvas = document.getElementById('gameCanvas');
    // Make canvas responsive or fixed? Original was fixed 800x600.
    // Let's keep it fixed for now as per original logic.
    window.game = new Game(canvas);
};
