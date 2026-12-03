import { DIFFICULTY_LEVELS, GAME_SETTINGS } from '../config/gameSettings.js';

/**
 * Main Menu UI component rendered inside MenuScene.
 */
export class MainMenu {
    constructor(scene, {
        progressManager,
        saveManager,
        levelManager,
        onContinue,
        onOpenLevelSelect,
        onResetProgress
    }) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(10);

        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;

        const title = scene.add
            .text(w / 2, 95, GAME_SETTINGS.title, {
                fontSize: '46px',
                fontStyle: 'bold',
                color: '#00e5ff',
                stroke: '#0c4a6e',
                strokeThickness: 6
            })
            .setOrigin(0.5);

        const subtitle = scene.add
            .text(w / 2, 142, GAME_SETTINGS.subtitle, {
                fontSize: '18px',
                fontStyle: 'bold',
                color: '#a855f7',
                letterSpacing: 4
            })
            .setOrigin(0.5);

        const totalShields = progressManager.getTotalShieldPoints();
        const publishedCount = levelManager.getAvailableLevels().length;
        const statsText = scene.add
            .text(w / 2, 185, `TOTAL SHIELDS COLLECTED: ${totalShields}   |   MISSIONS: ${publishedCount}`, {
                fontSize: '14px',
                color: '#cbd5e1'
            })
            .setOrigin(0.5);

        const continueId = progressManager.getContinueLevelId();
        const continueLevel = continueId ? levelManager.getLevelById(continueId) : null;
        const continueLabel = continueLevel
            ? `CONTINUE: ${continueLevel.name.toUpperCase()}`
            : 'START MISSION';

        const continueBtn = this._createButton(w / 2, 255, continueLabel, '#22c55e', () => {
            onContinue?.(continueId);
        });

        const selectBtn = this._createButton(w / 2, 315, 'SELECT LEVEL', '#00e5ff', () => {
            onOpenLevelSelect?.();
        });

        // Difficulty override cycle button
        const settings = saveManager.getSettings();
        const getDiffLabel = (val) => `DIFFICULTY: ${val ? val.toUpperCase() : 'LEVEL DEFAULT'}`;
        const diffBtn = this._createButton(w / 2, 375, getDiffLabel(settings.difficultyOverride), '#f59e0b', () => {
            const options = [null, ...DIFFICULTY_LEVELS.filter((d) => d !== 'Custom')];
            const current = saveManager.getSettings().difficultyOverride || null;
            const next = options[(options.indexOf(current) + 1) % options.length];
            saveManager.updateSettings({ difficultyOverride: next });
            diffBtn.setText(getDiffLabel(next));
        });

        // Sound toggle
        const getSoundLabel = (enabled) => `SOUND EFFECTS: ${enabled ? 'ON' : 'OFF'}`;
        const soundBtn = this._createButton(w / 2, 435, getSoundLabel(settings.sfxEnabled !== false), '#cbd5e1', () => {
            const nextVal = !(saveManager.getSettings().sfxEnabled !== false);
            saveManager.updateSettings({ sfxEnabled: nextVal });
            soundBtn.setText(getSoundLabel(nextVal));
        });

        // Reset progress
        let confirmReset = false;
        const resetBtn = this._createButton(w / 2, 495, 'RESET PROGRESS', '#ef4444', () => {
            if (!confirmReset) {
                confirmReset = true;
                resetBtn.setText('CLICK AGAIN TO CONFIRM RESET');
                scene.time.delayedCall(3000, () => {
                    if (resetBtn.scene) {
                        confirmReset = false;
                        resetBtn.setText('RESET PROGRESS');
                    }
                });
                return;
            }
            onResetProgress?.();
        });

        const controlsHint = scene.add
            .text(w / 2, h - 30, 'Controls: WASD or Arrow Keys to Pilot  |  ESC to Pause', {
                fontSize: '13px',
                color: '#64748b'
            })
            .setOrigin(0.5);

        this.container.add([
            title,
            subtitle,
            statsText,
            continueBtn,
            selectBtn,
            diffBtn,
            soundBtn,
            resetBtn,
            controlsHint
        ]);
    }

    _createButton(x, y, label, color, onClick) {
        const btn = this.scene.add
            .text(x, y, label, {
                fontSize: '17px',
                fontStyle: 'bold',
                color,
                backgroundColor: '#0f172a',
                padding: { x: 22, y: 10 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', () => onClick?.());
        return btn;
    }

    show() {
        this.container.setVisible(true);
    }

    hide() {
        this.container.setVisible(false);
    }

    destroy() {
        this.container?.destroy(true);
        this.container = null;
    }
}
