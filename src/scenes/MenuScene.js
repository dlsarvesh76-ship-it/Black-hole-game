import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { gameRegistry } from '../core/GameRegistry.js';
import { LevelSelection } from '../ui/LevelSelection.js';
import { MainMenu } from '../ui/MainMenu.js';

/**
 * Main Menu and Scalable Level Selection host scene.
 */
export class MenuScene extends Phaser.Scene {
    constructor() {
        super('MenuScene');
        this.mainMenu = null;
        this.levelSelection = null;
    }

    init(data = {}) {
        this._initialView = data.view || 'main';
    }

    create() {
        this.cameras.main.setBackgroundColor('#020617');
        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;

        // Animated ambient starfield
        for (let i = 0; i < 140; i++) {
            const star = this.add.circle(
                Phaser.Math.Between(0, w),
                Phaser.Math.Between(0, h),
                Phaser.Math.Between(1, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.25, 0.9)
            );
            if (i % 5 === 0) {
                this.tweens.add({
                    targets: star,
                    alpha: { from: 0.2, to: 1 },
                    duration: Phaser.Math.Between(1200, 2600),
                    yoyo: true,
                    repeat: -1
                });
            }
        }

        const levelManager = gameRegistry.getService('levelManager');
        const progressManager = gameRegistry.getService('progressManager');
        const saveManager = gameRegistry.getService('saveManager');
        const assetManager = gameRegistry.getService('assetManager');

        const includeUnpublished =
            typeof window !== 'undefined' &&
            new URLSearchParams(window.location.search).get('dev') === '1';

        this.mainMenu = new MainMenu(this, {
            progressManager,
            saveManager,
            levelManager,
            onContinue: (levelId) => {
                assetManager?.playSfx('ui_click');
                if (levelId) {
                    this.scene.start('GameplayScene', { levelId });
                }
            },
            onOpenLevelSelect: () => {
                assetManager?.playSfx('ui_click');
                this.mainMenu.hide();
                this.levelSelection.show();
            },
            onResetProgress: () => {
                assetManager?.playSfx('ui_click');
                progressManager.resetProgress();
                this.scene.restart({ view: 'main' });
            }
        });

        this.levelSelection = new LevelSelection(this, {
            levelManager,
            progressManager,
            includeUnpublished,
            onSelectLevel: (levelId) => {
                assetManager?.playSfx('ui_click');
                this.scene.start('GameplayScene', { levelId });
            },
            onBack: () => {
                assetManager?.playSfx('ui_click');
                this.levelSelection.hide();
                this.mainMenu.show();
            }
        });

        if (this._initialView === 'levels') {
            this.mainMenu.hide();
            this.levelSelection.show();
        }

        this.events.once('shutdown', this.cleanup, this);
    }

    cleanup() {
        this.mainMenu?.destroy();
        this.levelSelection?.destroy();
        this.mainMenu = null;
        this.levelSelection = null;
    }
}
