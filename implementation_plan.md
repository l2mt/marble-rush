# Implementation Plan - Pause Functionality

## Goal
Add a pause feature to the game that stops gameplay updates and shows a "PAUSED" overlay when the user presses 'P' or 'Escape'.

## Proposed Changes

### [index.html](file:///c:/games/marble-rush/index.html)

#### [MODIFY] Input Class
- Add `pausePressed` state to track if the pause key was hit.
- Listen for 'p', 'P', or 'Escape' in `keydown`.

#### [MODIFY] Game Class
- Add `this.paused = false` in constructor.
- In `loop(t)`:
    - Check `this.input.consumePausePress()`.
    - If pause is toggled, switch `this.paused` state.
    - If `this.paused` is true:
        - Skip `update` calls for background, level, player, particles.
        - Draw the game scene (so it doesn't disappear).
        - Draw a semi-transparent black rectangle over the screen.
        - Draw "PAUSED" text in the center.
    - If `this.paused` is false:
        - Execute normal update logic.

## Verification Plan

### Manual Verification
1.  **Start Game:** Load the game and select a character.
2.  **Pause:** Press 'P' or 'Escape' while moving or jumping.
3.  **Check:**
    -   Character should freeze in mid-air.
    -   Timer should stop.
    -   "PAUSED" overlay should appear.
4.  **Resume:** Press 'P' or 'Escape' again.
5.  **Check:**
    -   Game should resume immediately.
    -   Physics should continue smoothly.
