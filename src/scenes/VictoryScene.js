import Phaser from 'phaser';
import { gameRegistry } from '../core/GameRegistry.js';
import { formatTime } from '../utils/helpers.js';
import { renderResultPanel } from '../ui/LevelComplete.js';

/**
 * Displayed upon completing a level's objectives (Level Complete or Final Victory).
 */
export class VictoryScene extends Phaser.Scene {
    constructor() {
        super('VictoryScene');
    }

    init(data = {}) {
        this.result = data;
    }

    create() {
        const levelManager = gameRegistry.getService('levelManager');
        const nextLevel = this.result.unlockedNextId
            ? levelManager?.getLevelById(this.result.unlockedNextId)
            : null;

        const actions = [];
        if (nextLevel) {
            actions.push({
                label: 'NEXT LEVEL',
                color: '#22c55e',
                onClick: () => {
                    gameRegistry.getService('assetManager')?.playSfx('ui_click');
                    this.scene.start('GameplayScene', { levelId: nextLevel.id });
                }
            });
        }
        actions.push(
            {
                label: 'REPLAY LEVEL',
                color: '#38bdf8',
                onClick: () => this.scene.start('GameplayScene', { levelId: this.result.levelId })
            },
            {
                label: 'MAIN MENU',
                color: '#94a3b8',
                onClick: () => this.scene.start('MenuScene', { view: 'main' })
            }
        );

        const isFinalVictory = !nextLevel;
        const levelTag = this.result.levelNumber ? `LEVEL ${this.result.levelNumber}` : 'LEVEL';
        renderResultPanel(this, {
            title: isFinalVictory ? 'FINAL VICTORY!' : `${levelTag} COMPLETED!`,
            titleColor: '#22c55e',
            subtitle: isFinalVictory
                ? `Earth Reached — ${this.result.levelName || 'All Missions Complete'}`
                : this.result.levelName || 'Sector Cleared',
            statsLines: [
                `Shields Collected: ${this.result.shieldsCollected ?? 0}`,
                `Total Score: ${this.result.score ?? 0}`,
                `Remaining Hull: ${this.result.hullPercent ?? 100}%`,
                `Completion Time: ${formatTime(this.result.completionTime ?? 0)}`
            ],
            actions
        });
    }
}
