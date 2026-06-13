// Data-driven entity registry. Maps ASCII tile characters to factory
// functions so Level.js can create entities without hardcoded imports.
// Adding a new entity type = one line in this registry.

import { Enemy } from '../entities/Enemy.js';
import { FlyingEnemy } from '../entities/FlyingEnemy.js';
import { ShootingEnemy } from '../entities/ShootingEnemy.js';
import { Collectible } from '../entities/Collectible.js';
import { Boss } from '../entities/Boss.js';
import { Checkpoint } from '../entities/Checkpoint.js';

/**
 * @callback EntityFactory
 * @param {number} x World x position
 * @param {number} y World y position
 * @param {object} deps Dependencies { audio, bossType }
 * @returns {Entity}
 */

/** @type {Object<string, EntityFactory>} */
export const ENTITY_REGISTRY = {
    // 2 = Player start (handled separately in Level.js)
    // 3 = Goal (handled separately in Level.js)
    8: (x, y, deps) => new Collectible(x, y, 'P'),       // Double-jump powerup
    9: (x, y, deps) => new Enemy(x, y),                    // Ground enemy
    16: (x, y, deps) => new Collectible(x, y, 'C'),        // Coin
    17: (x, y, deps) => new Collectible(x, y, 'FireFlower'),
    18: (x, y, deps) => new Collectible(x, y, 'IceFlower'),
    19: (x, y, deps) => new Boss(x, y, deps.bossType),     // Boss
    20: (x, y, deps) => new Checkpoint(x, y, deps.audio),  // Checkpoint
    21: (x, y, deps) => new FlyingEnemy(x, y),             // Flying enemy
    22: (x, y, deps) => new ShootingEnemy(x, y, deps.audio), // Shooting enemy
};
