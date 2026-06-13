import { vi } from 'vitest';

class FakeStorage {
    constructor() { this.store = new Map(); }
    getItem(key) { return this.store.get(key) ?? null; }
    setItem(key, value) { this.store.set(key, String(value)); }
    removeItem(key) { this.store.delete(key); }
    clear() { this.store.clear(); }
}

Object.defineProperty(window, 'localStorage', {
    value: new FakeStorage(),
    configurable: true
});

export class MockGradient {
    constructor() { this.stops = []; }
    addColorStop(offset, color) { this.stops.push({ offset, color }); }
}

export class MockCanvasCtx {
    constructor() {
        this.calls = [];
        this.fillStyle = '#000000';
        this.strokeStyle = '#000000';
        this.lineWidth = 1;
        this.font = '10px sans-serif';
        this.textAlign = 'left';
        this.globalAlpha = 1;
        this._stack = [];
    }

    _log(method, args = []) {
        this.calls.push({
            method,
            args: [...args],
            state: {
                fillStyle: this.fillStyle,
                strokeStyle: this.strokeStyle,
                lineWidth: this.lineWidth,
                font: this.font,
                textAlign: this.textAlign,
                globalAlpha: this.globalAlpha
            }
        });
    }

    clearRect(...args) { this._log('clearRect', args); }
    fillRect(...args) { this._log('fillRect', args); }
    strokeRect(...args) { this._log('strokeRect', args); }
    fillText(...args) { this._log('fillText', args); }
    strokeText(...args) { this._log('strokeText', args); }
    beginPath(...args) { this._log('beginPath', args); }
    closePath(...args) { this._log('closePath', args); }
    moveTo(...args) { this._log('moveTo', args); }
    lineTo(...args) { this._log('lineTo', args); }
    bezierCurveTo(...args) { this._log('bezierCurveTo', args); }
    arc(...args) { this._log('arc', args); }
    fill(...args) { this._log('fill', args); }
    stroke(...args) { this._log('stroke', args); }
    translate(...args) { this._log('translate', args); }
    rotate(...args) { this._log('rotate', args); }
    scale(...args) { this._log('scale', args); }
    drawImage(...args) { this._log('drawImage', args); }
    createLinearGradient(...args) { this._log('createLinearGradient', args); return new MockGradient(); }
    createRadialGradient(...args) { this._log('createRadialGradient', args); return new MockGradient(); }
    save() {
        this._log('save');
        this._stack.push({
            fillStyle: this.fillStyle,
            strokeStyle: this.strokeStyle,
            lineWidth: this.lineWidth,
            font: this.font,
            textAlign: this.textAlign,
            globalAlpha: this.globalAlpha
        });
    }
    restore() {
        this._log('restore');
        if (this._stack.length) Object.assign(this, this._stack.pop());
    }
    callsOf(method) { return this.calls.filter(call => call.method === method); }
    called(method) { return this.calls.some(call => call.method === method); }
}

export function createMockCanvas(width = 800, height = 600) {
    const ctx = new MockCanvasCtx();
    const canvas = {
        width,
        height,
        getContext: vi.fn((type) => type === '2d' ? ctx : null),
        getBoundingClientRect: vi.fn(() => ({ left: 0, top: 0, width, height }))
    };
    ctx.canvas = canvas;
    return { canvas, ctx };
}

export function setupGameDOM() {
    document.body.innerHTML = `
        <div id="uiOverlay" style="display:none">
            <span id="scoreVal">0</span>
            <span id="timeVal">0.00</span>
        </div>
        <div id="nameField"><input id="playerName" /></div>
    `;
    return {
        overlay: document.getElementById('uiOverlay'),
        scoreVal: document.getElementById('scoreVal'),
        timeVal: document.getElementById('timeVal'),
        nameField: document.getElementById('nameField'),
        nameInput: document.getElementById('playerName')
    };
}
