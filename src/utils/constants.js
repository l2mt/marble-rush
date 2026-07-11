export const TILE_SIZE = 40;
export const GRAVITY = 1500;
export const TERMINAL_VELOCITY = 1200;
export const ENEMY_STOMP_GRACE = 0.15;
export const BOOST_FX_COOLDOWN = 0.25;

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
    goal: '#FFD700',        // Gold for goal star
    projectileFire: '#FF7043',
    projectileIce: '#4FC3F7'
};

export const VISUAL_THEMES = {
    hill: {
        skyTop: '#18B9E6',
        skyBottom: '#087998',
        far: '#4DB56F',
        mid: '#16856A',
        near: '#076B70',
        cloud: 'rgba(255, 255, 255, 0.62)',
        tileTop: '#8AD64F',
        tileTopDark: '#4D9A2D',
        tileBody: '#6B432F',
        tileBodyDark: '#3C241A',
        platform: '#A46C42',
        platformDark: '#5E3828',
        accent: '#FFD45A',
        hazard: '#DADDE2',
        hazardDark: '#77808C',
        checkpoint: '#FFD75A',
        checkpointIdle: '#3F7DFF'
    },
    speed: {
        skyTop: '#35106B',
        skyBottom: '#10172F',
        far: '#6330A2',
        mid: '#2A4E8B',
        near: '#111B38',
        cloud: 'rgba(255, 137, 246, 0.22)',
        tileTop: '#39E9FF',
        tileTopDark: '#1476D4',
        tileBody: '#20283F',
        tileBodyDark: '#0B0F1E',
        platform: '#303C59',
        platformDark: '#111827',
        accent: '#FF4DE1',
        hazard: '#CCD6FF',
        hazardDark: '#65718F',
        checkpoint: '#32F5FF',
        checkpointIdle: '#FF4DE1'
    },
    kaizo: {
        skyTop: '#9FDBFF',
        skyBottom: '#6E9EC3',
        far: '#BFC8C0',
        mid: '#81978C',
        near: '#52675E',
        cloud: 'rgba(255, 255, 255, 0.5)',
        tileTop: '#8CB78E',
        tileTopDark: '#456D53',
        tileBody: '#737D76',
        tileBodyDark: '#3C4644',
        platform: '#8E968D',
        platformDark: '#555E59',
        accent: '#FF7748',
        hazard: '#E7E9EB',
        hazardDark: '#6F767C',
        checkpoint: '#6EE7FF',
        checkpointIdle: '#7D5CFF'
    },
    neon: {
        skyTop: '#08091D',
        skyBottom: '#15072D',
        far: '#2E155E',
        mid: '#12335E',
        near: '#090D1F',
        cloud: 'rgba(255, 0, 156, 0.18)',
        tileTop: '#FF2AC3',
        tileTopDark: '#7D2CFF',
        tileBody: '#181B2B',
        tileBodyDark: '#050711',
        platform: '#242942',
        platformDark: '#0B0F1D',
        accent: '#27E6FF',
        hazard: '#F4F7FF',
        hazardDark: '#A720FF',
        checkpoint: '#FF2AC3',
        checkpointIdle: '#27E6FF'
    }
};

export function assetUrl(path, baseUrl = import.meta.env?.BASE_URL || './') {
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const normalizedPath = path.replace(/^\/+/, '');
    return `${normalizedBase}assets/${normalizedPath}`;
}

export const BACKGROUND_IMAGES = {
    hill: assetUrl('backgrounds/green-hill.png'),
    speed: assetUrl('backgrounds/speed-highway.png'),
    kaizo: assetUrl('backgrounds/kaizo-jump.png'),
    neon: assetUrl('backgrounds/neon-skyline.png')
};

export const SPRITE_IMAGES = {
    enemyBlock: assetUrl('sprites/processed/enemy-block.png'),
    enemyFlying: assetUrl('sprites/processed/enemy-flying.png'),
    enemyShooter: assetUrl('sprites/processed/enemy-shooter.png'),
    bossCrusher: assetUrl('sprites/processed/boss-crusher.png'),
    bossMecha: assetUrl('sprites/processed/boss-mecha.png'),
    bossGravity: assetUrl('sprites/processed/boss-gravity.png'),
    bossSkyline: assetUrl('sprites/processed/boss-skyline.png'),
    playerChirisAtlas: assetUrl('sprites/processed/player-chiris-atlas-128.png'),
    playerChirisMenu: assetUrl('sprites/processed/player-chiris-menu.png')
};

export const PLAYER_SPRITE_ANIMATIONS = {
    chiris: {
        spriteKey: 'playerChirisAtlas',
        previewSpriteKey: 'playerChirisMenu',
        frameWidth: 128,
        frameHeight: 128,
        drawWidth: 74,
        drawHeight: 88,
        anchorX: 0.5,
        anchorY: 0.98,
        walkSpeed: 45,
        runSpeed: 360,
        skidSpeed: 240,
        shootDuration: 0.22,
        animations: {
            idle: { row: 0, frames: 4, fps: 5, loop: true },
            walk: { row: 1, frames: 6, fps: 10, loop: true },
            run: { row: 2, frames: 8, fps: 16, loop: true },
            jump: { row: 3, frames: 3, fps: 10, loop: false },
            fall: { row: 4, frames: 3, fps: 8, loop: true },
            skid: { row: 5, frames: 4, fps: 12, loop: true },
            shoot: { row: 6, frames: 6, fps: 18, loop: false },
            death: { row: 7, frames: 6, fps: 10, loop: false },
            victory: { row: 8, frames: 6, fps: 8, loop: true }
        }
    }
};

export const UI_COLORS = {
    white: '#FFFFFF',
    black: '#000000',
    hudShadow: 'rgba(0, 0, 0, 0.7)',
    mutedText: '#CCCCCC',
    panelText: '#DDDDDD',
    heart: '#E53935',
    heartStroke: '#7F0000',
    emptyHeart: 'rgba(0, 0, 0, 0.35)',
    emptyHeartStroke: 'rgba(255, 255, 255, 0.5)',
    success: '#00FF00',
    warning: '#FFFF00',
    danger: '#FF0000',
    lifeFlash: '#FF69B4',
    gameOver: '#E74C3C',
    win: '#FFD700'
};

export const TILE_MAP = {
    ' ': 0, '#': 1, 'S': 2, 'G': 3, '^': 4,
    'E': 9, 'P': 8, '-': 10,
    'M': 13, // Spring
    '>': 14, // Boost Right
    '<': 15, // Boost Left
    'o': 16, // Coin
    'F': 17, // Fire Flower
    'I': 18, // Ice Flower
    'B': 19, // Boss
    'C': 20, // Checkpoint
    '@': 21, // Flying Enemy (Bat)
    '!': 22  // Shooting Enemy (Plant)
};

export const SKINS = {
    RED: { name: 'Magma', stops: [{ p: 0, c: '#ff9a9e' }, { p: 1, c: '#fecfef' }] },
    BLUE: { name: 'Sonic Blue', stops: [{ p: 0, c: '#2980b9' }, { p: 1, c: '#6dd5fa' }] }, // Sonic reference
    GOLD: { name: 'Golden Mario', stops: [{ p: 0, c: '#FDC830' }, { p: 1, c: '#F37335' }] }, // Mario reference
    CHIRIS: {
        name: 'Chiris',
        stops: [{ p: 0, c: '#0B5EC7' }, { p: 1, c: '#3DA2FF' }],
        sprite: PLAYER_SPRITE_ANIMATIONS.chiris
    }
};

export const PROJECTILE = {
    radius: 8,
    fireSpeed: 900,
    iceSpeed: 650,
    iceGravity: 1000,
    iceInitialLift: 320,
    lifeTime: 2.5,
    cooldown: {
        fire: 0.35,
        ice: 0.55
    }
};

export function randomRange(min, max) {
    return Math.random() * (max - min) + min;
}
