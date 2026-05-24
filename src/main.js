import './style.css';
import { Game } from './core/Game.js';

window.onload = () => {
    const canvas = document.getElementById('gameCanvas');
    new Game(canvas);
};
