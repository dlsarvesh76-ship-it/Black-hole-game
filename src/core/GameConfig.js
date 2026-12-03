import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { BootScene } from '../scenes/BootScene.js';
import { GameOverScene } from '../scenes/GameOverScene.js';
import { GameplayScene } from '../scenes/GameplayScene.js';
import { MenuScene } from '../scenes/MenuScene.js';
import { VictoryScene } from '../scenes/VictoryScene.js';

export function createPhaserConfig() {
    return {
        type: Phaser.AUTO,
        parent: 'game',
        width: GAME_SETTINGS.width,
        height: GAME_SETTINGS.height,
        backgroundColor: '#020617',
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        physics: {
            default: 'arcade',
            arcade: {
                debug: false
            }
        },
        scene: [BootScene, MenuScene, GameplayScene, VictoryScene, GameOverScene]
    };
}
