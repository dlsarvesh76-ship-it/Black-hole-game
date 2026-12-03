import Phaser from 'phaser';
import './style.css';
import { createPhaserConfig } from './core/GameConfig.js';
import { gameRegistry } from './core/GameRegistry.js';
import { REGISTERED_LEVELS } from './levels/levelRegistry.js';
import { AssetManager } from './managers/AssetManager.js';
import { DifficultyManager } from './managers/DifficultyManager.js';
import { LevelManager } from './managers/LevelManager.js';
import { ProgressManager } from './managers/ProgressManager.js';
import { SaveManager } from './managers/SaveManager.js';

function bootstrapGame() {
    const saveManager = new SaveManager();
    const levelManager = new LevelManager(REGISTERED_LEVELS);
    const progressManager = new ProgressManager(saveManager, levelManager);
    const difficultyManager = new DifficultyManager(saveManager);
    const assetManager = new AssetManager(saveManager);

    gameRegistry.registerService('saveManager', saveManager);
    gameRegistry.registerService('levelManager', levelManager);
    gameRegistry.registerService('progressManager', progressManager);
    gameRegistry.registerService('difficultyManager', difficultyManager);
    gameRegistry.registerService('assetManager', assetManager);

    return new Phaser.Game(createPhaserConfig());
}

bootstrapGame();
