# AGENTS.md — Chiris Rush

## Commands
```bash
npm run dev          # Vite dev server (opens browser)
npm run build        # Production build → dist/
npm test             # Run all Vitest tests (jsdom)
npm run test:watch   # Vitest in watch mode
```

## Architecture

| Directory | Responsibility |
|-----------|---------------|
| `src/core/` | Engine subsystems: `Game`, `GameState`, `Input`, `Camera`, `Audio`, `Background`, `Hud`, `Overlays`, `Menu`, `StorageManager`, `TransitionManager`, `GameView`, `LevelThemes` |
| `src/entities/` | Game objects: `Player`, `Enemy`, `FlyingEnemy`, `ShootingEnemy`, `Boss`, `Collectible`, `Checkpoint`, `Projectile`, `Particle` |
| `src/levels/` | `Level.js` (grid parser + runtime), `levelData.js` (ASCII level definitions) |
| `src/utils/` | `constants.js` (tile map, colors, themes, physics), `entityRegistry.js` (tile→factory), `spriteAssets.js` |

**Entry point:** `src/main.js` creates `new Game(canvas)` on `window.load`.

## Key Conventions

### Entity System
- All entities extend `class Entity` (`src/entities/Entity.js`) with `update(dt, ctx)` and `draw(ctx, camera)`.
- Adding a new entity type requires three changes:
  1. Add the tile character to `TILE_MAP` in `constants.js`
  2. Add a factory in `ENTITY_REGISTRY` in `entityRegistry.js`
  3. Add routing in `Level._addEntity()` for the correct list (enemies, collectibles, etc.)
- The `ctx` passed to `update()` varies by entity type — check the call sites in `Level.update()` and `Player.update()`.

### Audio
- `AudioManager` is exported as a singleton: `import { audio } from '../core/Audio.js'`.
- When writing entity code that uses audio, inject it via constructor parameter (`audioParam = null`) with `this.audio = audioParam || audio`. This enables testing with `NullAudio` (`src/__tests__/doubles/NullAudio.js`).

### Constants
- No hardcoded hex colors, tile values, or physics numbers. Use `src/utils/constants.js`.
- `TILE_MAP` maps ASCII chars → tile IDs. `VISUAL_THEMES` defines per-level palettes.

### Style
- ES modules only (`import`/`export`). No `require`.
- All logic in classes. No `window` globals.
- `index.html` is for DOM structure only — never put game logic there.

### Levels
- Edit `src/levels/levelData.js` to create/modify levels. ASCII art format.
- Valid tile chars are defined in `TILE_MAP`. Unknown chars are warned and treated as empty.
- Level dimensions are auto-computed from content (trailing spaces trimmed).

### State Machine
- `GameState` manages `MENU` → `PLAY` → `GAME_OVER` / `GAME_WON`.
- `TransitionManager` handles timed delays (boss defeat, etc.).
- `GameState` methods access `this.game` (the `Game` instance) — keep this coupling minimal.

### Testing
- Vitest with jsdom environment. Config in `vitest.config.js`.
- Test setup in `src/__tests__/setup.js`: provides `MockCanvasCtx`, `FakeStorage`, `createMockCanvas`, `setupGameDOM`.
- `NullAudio` test double in `src/__tests__/doubles/NullAudio.js`.
- Tests that need a `Game` use `Object.create(Game.prototype)` + manual property assignment (see `GameLogic.test.js`).

### Vite
- `base: './'` — relative paths in production builds.
- Background/asset images live in `/assets/`. Imported via `BACKGROUND_IMAGES`/`SPRITE_IMAGES` in constants.

## Never Do
- Edit `index.html` for game logic or inline scripts.
- Use `require()` or CommonJS syntax.
- Hardcode colors, tile IDs, or physics values outside `constants.js`.
- Add `window` global state — use `Game` instance or constructor injection.
