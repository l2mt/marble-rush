# Plan de Refactorización Arquitectónica — Marble Rush v5.0

> **Origen:** [Análisis arquitectónico](./minimax.json) + [Análisis de implementación](./kimi.json)  
> **Fecha:** 2026-06-13  
> **Principio rector:** Cada tarea debe ser atómica, testeable de forma aislada, y compatible hacia atrás.

---

## 📊 Hallazgos Clave

| ID | Hallazgo | Severidad | Archivos |
|----|----------|-----------|----------|
| H-01 | Audio singleton acoplado (4 imports directos) rompe DI | 🔴 Alta | Audio.js, Player.js, Projectile.js, Checkpoint.js, Game.js |
| H-02 | Sin interfaz/contrato base para entidades; Level.js hardcodea imports | 🔴 Alta | Level.js + 9 entity files |
| H-03 | Player.update() monolítico (357 líneas, 7 tipos de colisión en cascada) | 🔴 Alta | Player.js |
| H-04 | Game.js concentra demasiadas responsabilidades (14 imports, state machine + transiciones + guardado) | 🟡 Media | Game.js |
| H-05 | Sin teardown de event listeners globales (keydown/keyup/mousedown en window) | 🟡 Media | Input.js, Game.js, main.js |
| H-06 | Boss.js (482 líneas): 4 estrategias como switch, draw() ~140 líneas | 🟡 Media | Boss.js |
| H-07 | Sin error boundary en game loop (excepción = crash silencioso) | 🟡 Media | Game.js |
| H-08 | Particle pool eviction FIFO sin prioridad (dust puede desplazar confetti) | 🟡 Media | Particle.js |
| H-09 | Sin preload de sprites (flicker en primer frame) | 🟢 Baja | spriteAssets.js, Game.js |
| H-10 | Fricción anclada a 60fps (Math.pow(friction, dt*60)) | 🟢 Baja | Player.js, Enemy.js |
| H-11 | Colisiones O(n²) sin spatial partitioning (irrelevante a escala actual) | 🟢 Baja | Player.js, Level.js, Projectile.js |

---

## FASE 1: Desacoplamiento y Testabilidad (P0)

> **Objetivo:** Eliminar los 3 bloqueos principales que impiden testear entidades en aislamiento y escalar el código.  
> **Esfuerzo estimado:** ~5-8 horas.  
> **Impacto:** Máximo retorno arquitectónico por hora invertida.

### Tarea 1.1 — Crear NullAudio test double

**Archivos:** `src/__tests__/doubles/NullAudio.js` (nuevo)  
**Esfuerzo:** 15 min  

```js
// src/__tests__/doubles/NullAudio.js
export class NullAudio {
  play(_sound) {}
  toggle() { return false; }
  resume() {}
  stopMusic() {}
  playMusic(_theme) {}
}
```

**Verificación:** `import { NullAudio } from '../doubles/NullAudio.js'` no lanza error.

---

### Tarea 1.2 — Agregar parámetro `audio` opcional a Player

**Archivos:** `src/entities/Player.js`  
**Esfuerzo:** 20 min  

- Constructor: agregar `audioParam = null` como último parámetro.
- Asignar `this.audio = audioParam || audio` (fallback al singleton actual).
- Reemplazar 4 llamadas directas a `audio.play(...)` por `this.audio.play(...)`.

**Verificación:** El juego corre idéntico. Test con NullAudio:
```js
const p = new Player(100, 100, fakeParticles, new NullAudio());
p.update(dt, input, level); // no lanza error al llamar audio.play()
```

---

### Tarea 1.3 — Agregar parámetro `audio` opcional a Projectile

**Archivos:** `src/entities/Projectile.js`  
**Esfuerzo:** 15 min  

- Mismo patrón que Tarea 1.2: parámetro opcional con fallback al singleton.
- Reemplazar `import { audio }` por referencia local `this.audio`.

**Verificación:** Los proyectiles reproducen sonido al impactar como antes.

---

### Tarea 1.4 — Agregar parámetro `audio` opcional a Checkpoint

**Archivos:** `src/entities/Checkpoint.js`  
**Esfuerzo:** 10 min  

- Mismo patrón: `audioParam` opcional con fallback.

**Verificación:** Checkpoint reproduce sonido al activarse.

---

### Tarea 1.5 — Pasar `audio` desde Game.js a las entidades

**Archivos:** `src/core/Game.js`  
**Esfuerzo:** 15 min  

- En `loadLevel()`: pasar `audio` al crear Player:  
  `new Player(startX, startY, this.particles, audio)`
- En `Level.js`: pasar `audio` al crear Projectile y Checkpoint (si se crean allí).

**Verificación:** El juego funciona sin cambios observables. Tests existentes no se rompen (usan fallback).

---

### Tarea 1.6 — Crear clase base Entity

**Archivos:** `src/entities/Entity.js` (nuevo)  
**Esfuerzo:** 20 min  

```js
export class Entity {
  constructor(x, y, width = 0, height = 0) {
    this.x = x; this.y = y;
    this.width = width; this.height = height;
    this.active = true;
  }
  /** @param {number} dt Delta time in seconds */
  /** @param {object} ctx Context object with { level, player, particles, camera } */
  update(dt, ctx) {}
  /** @param {CanvasRenderingContext2D} ctx */
  /** @param {Camera} camera */
  draw(ctx, camera) {}
}
```

**Verificación:** `new Entity(0, 0)` crea instancia. `e.update(0.016, {})` no lanza error.

---

### Tarea 1.7 — Hacer que Enemy extienda Entity

**Archivos:** `src/entities/Enemy.js`  
**Esfuerzo:** 10 min  

- `import { Entity } from './Entity.js'`
- `class Enemy extends Entity`
- Llamar `super(x, y, 40, 40)` en constructor.

**Verificación:** `enemy instanceof Entity` es `true`. El juego funciona igual.

---

### Tarea 1.8 — Hacer que FlyingEnemy extienda Entity

**Archivos:** `src/entities/FlyingEnemy.js`  
**Esfuerzo:** 10 min  

- `import { Entity } from './Entity.js'`
- `class FlyingEnemy extends Entity`
- `super(x, y, 32, 24)`

**Verificación:** `flyingEnemy instanceof Entity` es `true`.

---

### Tarea 1.9 — Hacer que ShootingEnemy extienda Entity

**Archivos:** `src/entities/ShootingEnemy.js`  
**Esfuerzo:** 10 min  

- `class ShootingEnemy extends Entity`
- `super(x, y, 40, 40)`

**Verificación:** `shootingEnemy instanceof Entity` es `true`.

---

### Tarea 1.10 — Hacer que Boss extienda Entity

**Archivos:** `src/entities/Boss.js`  
**Esfuerzo:** 10 min  

- `import { Entity } from './Entity.js'`
- `class Boss extends Entity`
- `super(x, y, cfg.width, cfg.height)`

**Verificación:** `boss instanceof Entity` es `true`.

---

### Tarea 1.11 — Hacer que Collectible extienda Entity

**Archivos:** `src/entities/Collectible.js`  
**Esfuerzo:** 10 min  

- `class Collectible extends Entity`
- `super(x, y, 24, 24)`

**Verificación:** `collectible instanceof Entity` es `true`.

---

### Tarea 1.12 — Hacer que Checkpoint extienda Entity

**Archivos:** `src/entities/Checkpoint.js`  
**Esfuerzo:** 10 min  

- `class Checkpoint extends Entity`
- `super(x, y, 40, 40)`

**Verificación:** `checkpoint instanceof Entity` es `true`.

---

### Tarea 1.13 — Hacer que Projectile extienda Entity

**Archivos:** `src/entities/Projectile.js`  
**Esfuerzo:** 10 min  

- `class Projectile extends Entity`
- `super(x, y, PROJECTILE.radius * 2, PROJECTILE.radius * 2)`

**Verificación:** `projectile instanceof Entity` es `true`.

---

### Tarea 1.14 — Unificar firma de update() a `update(dt, ctx)` en todas las entidades

**Archivos:** Los 9 entity files + `src/levels/Level.js`  
**Esfuerzo:** 1h  

- Cada `update(dt, level, player, particles)` → `update(dt, ctx)` donde `ctx = { level, player, particles, camera }`.
- Internamente, desestructurar: `const { level, player, particles } = ctx;`
- `Level.update()` pasa `{ level: this, player, particles, camera }` como ctx.

**Verificación:** El juego corre idéntico. Level.js itera con firma uniforme.

---

### Tarea 1.15 — Crear EntityRegistry data-driven

**Archivos:** `src/utils/entityRegistry.js` (nuevo), `src/levels/Level.js`  
**Esfuerzo:** 45 min  

```js
// src/utils/entityRegistry.js
import { Enemy } from '../entities/Enemy.js';
import { FlyingEnemy } from '../entities/FlyingEnemy.js';
// ... todos los imports

export const ENTITY_REGISTRY = {
  'E': (x, y, deps) => new Enemy(x, y),
  '@': (x, y, deps) => new FlyingEnemy(x, y),
  '!': (x, y, deps) => new ShootingEnemy(x, y, deps.audio),
  'B': (x, y, deps) => new Boss(x, y, deps.bossType),
  'P': (x, y, deps) => new Collectible(x, y, 'P'),
  'C': (x, y, deps) => new Collectible(x, y, 'C'),
  'F': (x, y, deps) => new Collectible(x, y, 'FireFlower'),
  'I': (x, y, deps) => new Collectible(x, y, 'IceFlower'),
};
```

- `Level.parseEntities()` usa `ENTITY_REGISTRY[char]?.(x, y, this.deps)` en vez de if/else.
- `Level` recibe `deps = { audio, bossType }` en constructor.
- Se mantienen los getters legacy (`get enemies()`, etc.) para compatibilidad.

**Verificación:** `Level.js` ya no tiene imports hardcodeados de entidades. Agregar entidad nueva = 1 línea en registry.

---

### Tarea 1.16 — Extraer `_applyInput()` de Player.update()

**Archivos:** `src/entities/Player.js`  
**Esfuerzo:** 20 min  

- Extraer líneas 28-33 (movimiento + intento de disparo) a `_applyInput(dt, input)`.
- `update()` llama `this._applyInput(dt, input)`.

**Verificación:** Movimiento y disparo funcionan igual.

---

### Tarea 1.17 — Extraer `_integrateMotion()` de Player.update()

**Archivos:** `src/entities/Player.js`  
**Esfuerzo:** 20 min  

- Extraer líneas 35-42 (fricción + overspeed decay + gravedad) a `_integrateMotion(dt)`.
- `update()` llama `this._integrateMotion(dt)`.

**Verificación:** Física idéntica. Test unitario con valores conocidos de dt.

---

### Tarea 1.18 — Extraer `_resolveTileCollisions()` de Player.handleCollisions()

**Archivos:** `src/entities/Player.js`, nuevo `src/physics/` opcional  
**Esfuerzo:** 1h  

- Extraer método `handleCollisions` a `_resolveTileCollisions(level, vertical, dt)`.
- La lógica de probe points, tile check, snap a tile, spring/boost, corner slip se mantiene intacta.
- `update()` llama `this._resolveTileCollisions(level, false, dt)` y `this._resolveTileCollisions(level, true, dt)`.

**Verificación:** Prueba manual en niveles con plataformas, resortes, boost pads. Corner slip intacto.

---

### Tarea 1.19 — Extraer `_resolveEntityInteractions()` de Player.checkInteractions()

**Archivos:** `src/entities/Player.js`  
**Esfuerzo:** 1h 30min  

- Extraer `checkInteractions()` a métodos separados:
  - `_checkEnemyCollisions(level, dt)` → retorna 'DEAD' o null
  - `_checkBossCollision(level, dt)` → retorna 'DEAD' o null
  - `_checkCollectiblePickups(level)` → retorna null
  - `_checkGoalReached(level)` → retorna 'WIN' o null
  - `_checkHazardCollision(level)` → retorna 'DEAD' o null
- `_resolveEntityInteractions(level, dt)` los orquesta en cascada.

**Verificación:** Todas las interacciones (stomp, muerte, pickup, goal, hazard) funcionan igual.

---

### Tarea 1.20 — Extraer `_updateAndScoreProjectiles()` 

**Archivos:** `src/entities/Player.js`  
**Esfuerzo:** 15 min  

- Extraer `updateProjectiles()` a `_updateAndScoreProjectiles(dt, level)` como ya está casi aislado.
- `update()` llama `this._updateAndScoreProjectiles(dt, level)`.

**Verificación:** Proyectiles funcionan, score se actualiza, bossDefeated flag se propaga.

---

## FASE 2: Robustez y Ciclo de Vida (P1)

> **Objetivo:** Prevenir memory leaks, crashes silenciosos, y preparar el código para HMR/resets.  
> **Esfuerzo estimado:** ~5-7 horas.

### Tarea 2.1 — Agregar `destroy()` a Input.js

**Archivos:** `src/core/Input.js`  
**Esfuerzo:** 15 min  

- Guardar referencias a los handlers registrados: `this._onKeyDown`, `this._onKeyUp`.
- Método `destroy()` que llama `window.removeEventListener('keydown', this._onKeyDown)` y `window.removeEventListener('keyup', this._onKeyUp)`.

**Verificación:** `input.destroy()` limpia listeners. `window._listeners` no contiene los handlers viejos.

---

### Tarea 2.2 — Agregar `destroy()` a Game.js

**Archivos:** `src/core/Game.js`  
**Esfuerzo:** 20 min  

- Guardar referencias a los handlers de `setupEventListeners()`: `this._mouseDownHandler`, `this._resumeHandler`, `this._muteHandler`.
- Método `destroy()`:
  ```js
  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('mousedown', this._mouseDownHandler);
    window.removeEventListener('keydown', this._resumeHandler);
    window.removeEventListener('keydown', this._muteHandler);
    this.input.destroy();
  }
  ```
- Guardar `this.rafId = requestAnimationFrame(this.loop)` en el constructor.

**Verificación:** `game.destroy()` detiene el loop y limpia todos los listeners.

---

### Tarea 2.3 — Reemplazar `window.onload` por `addEventListener`

**Archivos:** `src/main.js`  
**Esfuerzo:** 5 min  

- Cambiar `window.onload = () => new Game(...)` por `window.addEventListener('load', () => new Game(...))`.

**Verificación:** El juego inicia igual. No rompe otros scripts que usen `window.onload`.

---

### Tarea 2.4 — Extraer estado y handlers de Game.js a GameState

**Archivos:** `src/core/GameState.js` (nuevo), `src/core/Game.js`  
**Esfuerzo:** 1h 30min  

- `GameState` encapsula:
  - El estado actual (`MENU`, `PLAY`, `GAME_OVER`, `GAME_WON`)
  - `handlePlayerDeath(game)`, `handleLevelWin(game)`, `handleBossDefeated(game)`, `advanceAfterBoss(game)`, `returnToMenu(game)`
  - `startTransition(type, seconds)`, `updateTransition(dt)`
- `Game.js` delega a `this.gameState.handlePlayerDeath(this)` etc.

**Verificación:** Transiciones de estado funcionan idénticas. Tests de GameLogic pasan.

---

### Tarea 2.5 — Extraer gestión de transiciones a TransitionManager

**Archivos:** `src/core/TransitionManager.js` (nuevo), `src/core/GameState.js`  
**Esfuerzo:** 45 min  

- `TransitionManager` encapsula:
  - `start(type, seconds)`, `update(dt)`, `isActive()`
  - `onComplete` callback.
- `GameState` usa `this.transitions = new TransitionManager()`.

**Verificación:** Transición post-boss y post-win funcionan igual. Timer de 2s se respeta.

---

### Tarea 2.6 — Envolver game loop en try/catch

**Archivos:** `src/core/Game.js`  
**Esfuerzo:** 15 min  

```js
loop(t) {
  try {
    // ... lógica existente ...
  } catch (err) {
    console.error('[Game] Fatal error:', err);
    this.paused = true;
    this.ctx.fillStyle = 'rgba(0,0,0,0.8)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.fillStyle = '#ff4444';
    this.ctx.font = '16px monospace';
    this.ctx.fillText('ERROR: ' + err.message, 20, this.height / 2);
    return; // No seguir el loop
  }
  this.rafId = requestAnimationFrame(this.loop);
}
```

**Verificación:** Provocar error intencional en draw() → juego muestra mensaje en vez de congelarse.

---

### Tarea 2.7 — Agregar test de integración para ciclo de vida completo

**Archivos:** `src/__tests__/GameLifecycle.test.js` (nuevo)  
**Esfuerzo:** 30 min  

- Test: `game.destroy()` limpia listeners.
- Test: game loop se detiene tras `destroy()`.
- Test: error en update no crashea el loop.

---

## FASE 3: Extensibilidad y Pulido (P2-P3)

> **Objetivo:** Preparar el código para crecimiento futuro (más bosses, más entidades, más niveles).  
> **Esfuerzo estimado:** ~10-14 horas.

### Tarea 3.1 — Extraer BossBehavior como clase base polimórfica

**Archivos:** `src/entities/BossBehavior.js` (nuevo)  
**Esfuerzo:** 45 min  

```js
export class BossBehavior {
  constructor(boss) { this.boss = boss; }
  update(dt, ctx) {}     // { level, player, particles }
  draw(ctx, camera) {}   // renderizado procedural
  getPhase(hp, maxHp) { return 'normal'; }
  getAttackCooldown() { return 2.0; }
  getAttackRange() { return Infinity; }
}
```

---

### Tarea 3.2 — Extraer CrusherBehavior

**Archivos:** `src/entities/bosses/CrusherBehavior.js` (nuevo)  
**Esfuerzo:** 1h  

- Mover lógica de salto + ground slam desde Boss.js a esta clase.
- `update()`: detecta jugador en rango → salta → cae con daño.
- `draw()`: renderizado procedural de Crusher.

---

### Tarea 3.3 — Extraer MechaBehavior

**Archivos:** `src/entities/bosses/MechaBehavior.js` (nuevo)  
**Esfuerzo:** 1h  

- Mover lógica de dash horizontal.
- `draw()`: renderizado procedural de Mecha-Marble.

---

### Tarea 3.4 — Extraer GravityBehavior

**Archivos:** `src/entities/bosses/GravityBehavior.js` (nuevo)  
**Esfuerzo:** 1h  

- Mover lógica de hover + dive.
- `draw()`: renderizado procedural de Gravity Lord con halo.

---

### Tarea 3.5 — Extraer TyrantBehavior

**Archivos:** `src/entities/bosses/TyrantBehavior.js` (nuevo)  
**Esfuerzo:** 1h 30min  

- Mover lógica de 3 fases + drone summoning.
- `draw()`: renderizado procedural de Skyline Tyrant.
- `getPhase(hp, maxHp)`: retorna 1/2/3 según % de HP.

---

### Tarea 3.6 — Refactorizar Boss.js para usar behaviors

**Archivos:** `src/entities/Boss.js`  
**Esfuerzo:** 1h  

- Constructor: `this.behavior = createBehavior(type, this)` usando un factory.
- `update(dt, ctx)`: delega a `this.behavior.update(dt, ctx)` + clamp a arena.
- `draw(ctx, camera)`: delega a `this.behavior.draw(ctx, camera)` + health bar.

**Verificación:** Los 4 bosses funcionan igual. Agregar un 5to = crear archivo nuevo sin tocar Boss.js.

---

### Tarea 3.7 — Particle pool con eviction por prioridad

**Archivos:** `src/entities/Particle.js`  
**Esfuerzo:** 30 min  

```js
const PRIORITY = { dust:0, boost:1, sparkle:2, enemy_death:3, explosion:4, confetti:5 };

emit(x, y, type, count = 5) {
  for (let i = 0; i < count; i++) {
    if (this.particles.length >= MAX_PARTICLES) {
      let victimIdx = -1;
      let lowestPrio = PRIORITY[type];
      for (let j = 0; j < this.particles.length; j++) {
        if (PRIORITY[this.particles[j].type] <= lowestPrio) {
          lowestPrio = PRIORITY[this.particles[j].type];
          victimIdx = j;
        }
      }
      if (victimIdx >= 0) this.particles.splice(victimIdx, 1);
      else continue; // No evict — skip this particle
    }
    this.particles.push(new Particle(x, y, type));
  }
}
```

**Verificación:** Con pool lleno de dust, emitir confetti → dust se evicta, confetti entra.

---

### Tarea 3.8 — Preload de sprites al iniciar Game

**Archivos:** `src/utils/spriteAssets.js`, `src/core/Game.js` (opcional: `src/utils/AssetLoader.js`)  
**Esfuerzo:** 1h  

```js
// spriteAssets.js
export async function preloadSprites(spriteList) {
  const entries = Object.entries(spriteList);
  const results = await Promise.all(
    entries.map(([key, src]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { spriteCache.set(key, img); resolve(true); };
      img.onerror = () => { resolve(false); }; // No bloquear el juego
      img.src = src;
    }))
  );
  return results.every(Boolean);
}
```

- `Game.js` constructor: `preloadSprites(SPRITE_IMAGES).then(() => requestAnimationFrame(this.loop))`.
- Si tarda >100ms, dibujar "Loading..." en el canvas.

**Verificación:** Primer frame ya muestra sprites, sin flicker procedural.

---

### Tarea 3.9 — Fricción framerate-independent

**Archivos:** `src/entities/Player.js`, `src/entities/Enemy.js`  
**Esfuerzo:** 15 min  

- Reemplazar:
  ```js
  // Antes
  this.vx *= Math.pow(friction, dt * 60);
  // Después
  const k = -Math.log(friction) * 60;
  this.vx *= Math.exp(-k * dt);
  ```
- Calcular k una vez (constante por tipo de fricción).

**Verificación:** Prueba a 30fps, 60fps, 144fps → comportamiento de fricción idéntico.

---

### Tarea 3.10 — SpatialGrid opcional (solo si el juego escala)

**Archivos:** `src/utils/SpatialGrid.js` (nuevo)  
**Esfuerzo:** 1h 30min  

```js
export class SpatialGrid {
  constructor(cellSize = 128) { this.cellSize = cellSize; this.cells = new Map(); }
  clear() { this.cells.clear(); }
  insert(entity) { /* calcular celdas y agregar */ }
  query(x, y, w, h) { /* retornar entidades en celdas intersectadas */ }
}
```

- `Level.update()` construye la grid cada frame (solo si `this.useSpatialGrid = true`).
- `Player._checkEnemyCollisions()` usa `level.spatialGrid.query(...)` como optimización.
- **No activar por defecto** — solo si se superan ~50 entidades por nivel.

---

## 📋 Resumen de Tareas por Fase

| Fase | Tareas | Esfuerzo total | Impacto |
|------|--------|---------------|---------|
| **1: Desacoplamiento y Testabilidad** | 1.1 → 1.20 | ~5-8h | 🔴 Máximo — desbloquea tests, elimina acoplamiento |
| **2: Robustez y Ciclo de Vida** | 2.1 → 2.7 | ~5-7h | 🟡 Alto — previene leaks, crashes, habilita HMR |
| **3: Extensibilidad y Pulido** | 3.1 → 3.10 | ~10-14h | 🟢 Medio — prepara para crecimiento futuro |
| **Total** | 37 tareas | ~20-29h | |

---

## 🧪 Testing Strategy

Cada tarea debe incluir al menos un test que verifique:

1. **Antes de refactorizar:** snapshot test del comportamiento actual (manual o automatizado).
2. **Después de refactorizar:** el mismo snapshot test pasa sin cambios.
3. **Test de regresión:** correr los 18 tests existentes tras cada tarea (`npx vitest run`).

### Tests nuevos recomendados:

| Test | Archivo | Cubre |
|------|---------|-------|
| NullAudio no lanza errores | `doubles/NullAudio.test.js` | Tarea 1.1 |
| Player con NullAudio | `Player.test.js` | Tareas 1.2, 1.16-1.20 |
| Level parsea con EntityRegistry | `Level.test.js` | Tarea 1.15 |
| Game.destroy() limpia listeners | `GameLifecycle.test.js` | Tareas 2.1-2.3 |
| Error boundary no crashea loop | `GameLifecycle.test.js` | Tarea 2.6 |
| CrusherBehavior independiente | `bosses/CrusherBehavior.test.js` | Tarea 3.2 |
| Particle pool respeta prioridad | `Particle.test.js` | Tarea 3.7 |
| SpatialGrid insert/query | `SpatialGrid.test.js` | Tarea 3.10 |
