export const TILE_SIZE = 40;
export const GRAVITY = 1500;
export const TERMINAL_VELOCITY = 1200;

export const COLORS = {
    skyTop: '#00B4DB',
    skyBottom: '#0083B0',
    groundLight: '#7CB342', // Grass
    groundDark: '#5D4037',  // Dirt
    danger: '#E74C3C',
    spring: '#F06292',
    boost: '#00E5FF',
    coin: '#FFD700',
    enemy: '#DC143C',       // Red for enemies
    powerup: '#9C27B0',     // Purple for double jump orb
    goal: '#FFD700'         // Gold for goal star
};

export const TILE_MAP = {
    ' ': 0, '#': 1, 'S': 2, 'G': 3, '^': 4,
    'E': 9, 'P': 8, '-': 10,
    'M': 13, // Spring
    '>': 14, // Boost Right
    '<': 15, // Boost Left
    'o': 16  // Coin
};

export const SKINS = {
    RED: { name: 'Magma', stops: [{ p: 0, c: '#ff9a9e' }, { p: 1, c: '#fecfef' }] },
    BLUE: { name: 'Sonic Blue', stops: [{ p: 0, c: '#2980b9' }, { p: 1, c: '#6dd5fa' }] }, // Sonic reference
    GOLD: { name: 'Golden Mario', stops: [{ p: 0, c: '#FDC830' }, { p: 1, c: '#F37335' }] } // Mario reference
};

export function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}
