import Phaser from 'phaser';
import { gameRegistry } from '../core/GameRegistry.js';

/**
 * Bootstraps procedural textures and core runtime services before entering MenuScene.
 */
export class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    create() {
        const assetManager = gameRegistry.getService('assetManager');
        assetManager?.generateCoreTextures(this);

        // Optional ?level=level-001 deep link for testing
        let requestedLevel = null;
        if (typeof window !== 'undefined' && window.location?.search) {
            const params = new URLSearchParams(window.location.search);
            requestedLevel = params.get('level');
        }

        if (requestedLevel) {
            this.scene.start('GameplayScene', { levelId: requestedLevel });
        } else {
            this.scene.start('MenuScene');
        }
    }
}
