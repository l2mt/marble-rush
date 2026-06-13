const LEVEL_THEMES = ['hill', 'speed', 'kaizo', 'neon'];

export function themeForLevel(idx) {
    return LEVEL_THEMES[idx] ?? 'hill';
}

export function musicThemeForLevel(idx) {
    return themeForLevel(idx);
}
