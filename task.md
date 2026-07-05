# Tasks - Chiris Rush V5.0 Evolution

- [x] **Phase 1: Core Systems Upgrade** <!-- id: 10 -->
    - [x] Implement `Projectile` class (Fire/Ice logic) <!-- id: 11 -->
    - [x] Add `F` key input handling for shooting <!-- id: 12 -->
    - [x] Create `FireFlower` and `IceFlower` collectibles <!-- id: 13 -->

- [x] **Phase 2: Storage & Persistence** <!-- id: 20 -->
    - [x] Create `StorageManager` for `localStorage` <!-- id: 21 -->
    - [x] Save high scores on level completion <!-- id: 22 -->
    - [x] Display High Score table in Main Menu <!-- id: 23 -->

- [x] **Phase 3: Boss System** <!-- id: 30 -->
    - [x] Create base `Boss` class (health, states) <!-- id: 31 -->
    - [x] Implement Level 1 Boss: "The Crusher" <!-- id: 32 -->
    - [x] Integrate Boss fight at end of Level 1 <!-- id: 33 -->

- [x] **Phase 4: Level Expansion** <!-- id: 40 -->
    - [x] Redesign Level 1 (Expand width x3, add verticality) <!-- id: 41 -->
    - [x] Add Checkpoint system <!-- id: 42 -->

- [x] **Phase 5: Polish & Fixes** <!-- id: 50 -->
    - [x] Make Canvas Responsive (Fit to Window) <!-- id: 51 -->
    - [x] Fix Collision Bugs (Corner sticking, Boss bounds) <!-- id: 52 -->
    - [x] Implement Advanced Enemies (Flying & Shooting) <!-- id: 53 -->

- [x] **Phase 6: Visual Upgrade** <!-- id: 60 -->
    - [x] Generate modern visual mockup with imagegen <!-- id: 61 -->
    - [x] Add generated raster background art and parallax theme for each level <!-- id: 62 -->
    - [x] Theme villains, obstacles, checkpoints, and level tiles <!-- id: 63 -->
    - [x] Generate and integrate raster sprites for enemies and bosses <!-- id: 64 -->

- [ ] **Phase 7: Architecture Refactor** — See [`.ai-agents/arch-review/implementation-plan.md`](.ai-agents/arch-review/implementation-plan.md) <!-- id: 70 -->
    - [x] **Sub-phase 7.1: Desacoplamiento y Testabilidad** (P0, ~5-8h) <!-- id: 71 -->
        - [x] Audio DI: injectable en Player, Projectile, Checkpoint (T1.1-T1.5) <!-- id: 711 -->
        - [x] Entity base class + unified update(dt, ctx) (T1.6-T1.14) <!-- id: 712 -->
        - [x] EntityRegistry data-driven (T1.15) <!-- id: 713 -->
        - [x] Player decomposition: _applyInput, _integrateMotion, _handleJump, _resolveTileCollisions, _resolveEntityInteractions, _updateAndScoreProjectiles (T1.16-T1.20) <!-- id: 714 -->
    - [x] **Sub-phase 7.2: Robustez y Ciclo de Vida** (P1, ~5-7h) <!-- id: 72 -->
        - [x] Teardown: Input.destroy(), Game.destroy(), window.onload → addEventListener (T2.1-T2.3) <!-- id: 721 -->
        - [x] Extract GameState + TransitionManager from Game.js (T2.4-T2.5) <!-- id: 722 -->
        - [x] Error boundary: try/catch in game loop (T2.6) <!-- id: 723 -->
        - [x] Lifecycle integration tests updated (T2.7) <!-- id: 724 -->
    - [ ] **Sub-phase 7.3: Extensibilidad y Pulido** (P2-P3, ~10-14h) <!-- id: 73 -->
        - [ ] Boss behaviors as polymorphic classes (T3.1-T3.6) <!-- id: 731 -->
        - [ ] Particle pool priority-based eviction (T3.7) <!-- id: 732 -->
        - [ ] Sprite preload with loading screen (T3.8) <!-- id: 733 -->
        - [ ] Framerate-independent friction (T3.9) <!-- id: 734 -->
        - [ ] SpatialGrid (optional, T3.10) <!-- id: 735 -->

- [x] **Phase 8: Chiris Player Character Assets** <!-- id: 80 -->
    - [x] Copy original Chiris reference into raw sprite assets <!-- id: 81 -->
    - [x] Generate Chiris animation atlas with idle, walk, run, jump, fall, skid, shoot, death, and victory rows <!-- id: 82 -->
    - [x] Process generated atlas into transparent runtime assets and menu preview images <!-- id: 83 -->
    - [x] Register Chiris sprites and animation metadata in constants <!-- id: 84 -->
    - [x] Add Chiris as a selectable menu character <!-- id: 85 -->
    - [x] Render Chiris with state-based animation during gameplay while preserving existing circular physics <!-- id: 86 -->
    - [x] Verify Chiris selection, movement, jump, console stability, and frame cadence in browser automation <!-- id: 87 -->
