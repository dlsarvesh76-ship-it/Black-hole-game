import Phaser from 'phaser';
import { renderResultPanel } from '../ui/LevelComplete.js';

/**
 * Displayed when a level's losing condition triggers.
 */
export class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    init(data = {}) {
        this.result = data;
    }

    create() {
        renderResultPanel(this, {
            title: 'MISSION FAILED',
            titleColor: '#ef4444',
            subtitle: this.result.reason || 'Your ship was lost in deep space.',
            statsLines: [
                `Level: ${this.result.levelName || this.result.levelId || 'Unknown'}`,
                `Shields Collected: ${this.result.shieldsCollected ?? 0}`
            ],
            actions: [
                {
                    label: 'RETRY LEVEL',
                    color: '#00e5ff',
                    onClick: () => this.scene.start('GameplayScene', { levelId: this.result.levelId })
                },
                {
                    label: 'LEVEL SELECT',
                    color: '#cbd5e1',
                    onClick: () => this.scene.start('MenuScene', { view: 'levels' })
                },
                {
                    label: 'MAIN MENU',
                    color: '#94a3b8',
                    onClick: () => this.scene.start('MenuScene', { view: 'main' })
                }
            ]
        });
    }
}
