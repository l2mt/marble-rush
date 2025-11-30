# AGENTS.md - AI Development Guidelines

## 🤖 Protocolo para Agentes IA
Este documento define las reglas y estándares para cualquier LLM o Agente que trabaje en el proyecto **Marble Rush**.

### 1. Arquitectura del Proyecto
El proyecto ha migrado de un monolito a una arquitectura modular con **Vite**.
*   **Root:** `c:/games/marble-rush/`
*   **Entry Point:** `src/main.js` (inicializa `Game`).
*   **Core:** `src/core/` (Lógica del motor: `Game`, `Input`, `Camera`, `Background`).
*   **Entities:** `src/entities/` (Objetos de juego: `Player`, `Enemy`, `Particle`, `Collectible`).
*   **Levels:** `src/levels/` (`Level.js` y `levelData.js`).
*   **Utils:** `src/utils/` (Constantes y helpers).

### 2. Estándares de Código
*   **ES Modules:** Usa siempre `import` y `export`. No uses `require`.
*   **Clases:** La lógica de juego debe estar encapsulada en clases (`class Player { ... }`).
*   **Constantes:** No uses "números mágicos" ni colores hex hardcodeados. Usa `src/utils/constants.js`.
    *   *Incorrecto:* `ctx.fillStyle = '#FF0000';`
    *   *Correcto:* `import { COLORS } from '../utils/constants.js'; ... ctx.fillStyle = COLORS.enemy;`
*   **Estado Global:** Evita variables globales en `window`. El estado debe vivir dentro de la instancia de `Game` o pasarse como argumento (`update(dt, level)`).

### 3. Flujo de Trabajo
1.  **Lectura:** Antes de editar, lee `task.md` para ver el objetivo actual.
2.  **Edición:** Modifica los archivos en `src/`. **NUNCA** edites `index.html` para lógica de juego (solo para estructura DOM básica).
3.  **Verificación:**
    *   Si agregas archivos, asegúrate de importarlos correctamente.
    *   Usa `npm run dev` si tienes capacidad de ejecutar comandos.
4.  **Documentación:** Actualiza `task.md` al completar items.

### 4. Archivos Críticos
*   `src/utils/constants.js`: Aquí se definen la física (`GRAVITY`), colores y mapas de tiles.
*   `src/levels/levelData.js`: Aquí se diseñan los niveles (ASCII art).

---
**Nota:** Si encuentras código legado en `index.html` (comentarios antiguos), ignóralo. La verdad absoluta está en `src/`.
