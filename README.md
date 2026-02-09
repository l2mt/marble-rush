# Marble Rush

Marble Rush is a fast-paced 2D platformer built with JavaScript, HTML5 Canvas, and Vite.  
You control a marble through handcrafted levels filled with enemies, coins, springs, boost pads, checkpoints, and boss fights.

## Features

- 3 playable levels: `Green Hill Zone`, `Speed Highway`, and `Kaizo Jump`
- Multiple enemy types, including flying and shooting enemies
- Power-ups with projectile combat (fire and ice shots)
- Checkpoint respawn system
- Local high-score persistence using `localStorage`
- Playable boss encounter: `The Crusher`

## Requirements

- Node.js 18+ (recommended)
- npm

## Setup

```bash
npm install
```

## Commands

```bash
npm run dev
```
Starts the Vite development server.

```bash
npm run build
```
Builds the project for production into `dist/`.

```bash
npm run preview
```
Runs a local preview of the production build.

## Game Controls

- `A` or `Left Arrow`: Move left
- `D` or `Right Arrow`: Move right
- `W` or `Space`: Jump
- `F`: Shoot projectile (when a Fire or Ice power-up is active)
- `P` or `Esc`: Pause / Resume
- `Mouse Click` (main menu): Select marble skin and start

## Objective

- Reach the goal in each level
- Collect coins to increase score
- Defeat enemies and survive hazards
- Activate checkpoints to save respawn positions
