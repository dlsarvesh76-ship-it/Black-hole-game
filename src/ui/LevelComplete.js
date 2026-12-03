import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { formatTime } from '../utils/helpers.js';

/**
 * In-game Phaser UI Level Completion Popup rendered above all gameplay objects.
 * Uses a flat container (scale 1) so Phaser input hit-areas align 1:1 with screen coordinates.
 */
export class LevelCompletePopup {
    constructor(scene, {
        levelNumber,
        levelName,
        shieldsCollected = 0,
        hullPercent = 100,
        score = 0,
        completionTime = 0,
        nextLevel = null,
        onNextLevel,
        onReplay,
        onMainMenu
    }) {
        this.scene = scene;
        this._actionLocked = false;
        this._tweens = [];
        this.container = scene.add.container(0, 0).setDepth(100);

        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;
        const cx = w / 2;
        const cy = h / 2;
        const isFinalVictory = !nextLevel;

        // Dark transparent overlay blocking clicks to gameplay behind
        const overlay = scene.add
            .rectangle(cx, cy, w, h, 0x020617, 0.78)
            .setInteractive();

        // Glowing purple outer aura + cyan border
        const outerGlow = scene.add
            .rectangle(cx, cy, 556, 446, 0xa855f7, 0.14)
            .setStrokeStyle(3, 0xa855f7, 0.75);
        const panel = scene.add
            .rectangle(cx, cy, 540, 430, 0x0f172a, 0.96)
            .setStrokeStyle(2.5, 0x00e5ff, 0.95);

        const headingText = isFinalVictory
            ? 'FINAL MISSION COMPLETED!'
            : levelNumber
            ? `LEVEL ${levelNumber} COMPLETED!`
            : 'LEVEL COMPLETED!';

        const heading = scene.add
            .text(cx, cy - 172, headingText, {
                fontSize: isFinalVictory ? '26px' : '28px',
                fontStyle: 'bold',
                color: '#22c55e',
                stroke: '#052e16',
                strokeThickness: 4
            })
            .setOrigin(0.5);

        const subLabel = isFinalVictory
            ? `Earth Reached Successfully! — ${levelName || 'Final Mission'}`
            : levelName || 'Sector Cleared';
        const subtitle = scene.add
            .text(cx, cy - 132, subLabel, {
                fontSize: '15px',
                color: '#38bdf8',
                wordWrap: { width: 480 },
                align: 'center'
            })
            .setOrigin(0.5);

        const statsLines = [
            `Shields Collected: ${shieldsCollected}`,
            `Remaining Hull: ${hullPercent}%`,
            `Total Score: ${score}`,
            `Completion Time: ${formatTime(completionTime)}`
        ];

        const stats = scene.add
            .text(cx, cy - 52, statsLines.join('\n'), {
                fontSize: '16px',
                color: '#f8fafc',
                align: 'center',
                lineSpacing: 8
            })
            .setOrigin(0.5);

        this.container.add([overlay, outerGlow, panel, heading, subtitle, stats]);

        if (isFinalVictory) {
            const victoryBadge = scene.add
                .text(cx, cy + 20, '★ TOTAL VICTORY ★', {
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: '#facc15'
                })
                .setOrigin(0.5);
            this.container.add(victoryBadge);
            this._tweens.push(
                scene.tweens.add({
                    targets: victoryBadge,
                    scale: { from: 0.95, to: 1.1 },
                    duration: 700,
                    yoyo: true,
                    repeat: -1
                })
            );
        }

        const buttons = [];
        if (nextLevel) {
            buttons.push({
                label: 'NEXT LEVEL',
                color: '#22c55e',
                bg: '#064e3b',
                cb: onNextLevel
            });
            buttons.push({
                label: 'RESTART LEVEL',
                color: '#38bdf8',
                bg: '#0c4a6e',
                cb: onReplay
            });
        } else {
            buttons.push({
                label: 'PLAY AGAIN',
                color: '#38bdf8',
                bg: '#0c4a6e',
                cb: onReplay
            });
        }
        buttons.push({
            label: 'MAIN MENU',
            color: '#cbd5e1',
            bg: '#1e293b',
            cb: onMainMenu
        });

        const startY = cy + (isFinalVictory ? 72 : 52);
        this._buttons = [];

        buttons.forEach((btnCfg, idx) => {
            const btnY = startY + idx * 50;
            const btn = scene.add
                .text(cx, btnY, btnCfg.label, {
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: btnCfg.color,
                    backgroundColor: btnCfg.bg,
                    padding: { x: 34, y: 10 },
                    fixedWidth: 240,
                    align: 'center'
                })
                .setOrigin(0.5)
                .setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => {
                if (!this._actionLocked) btn.setScale(1.05);
            });
            btn.on('pointerout', () => {
                btn.setScale(1);
            });
            btn.on('pointerdown', () => {
                if (this._actionLocked) return;
                this._actionLocked = true;
                btn.setScale(0.96);
                for (const b of this._buttons) {
                    b.disableInteractive?.();
                }
                btnCfg.cb?.();
            });

            this._buttons.push(btn);
            this.container.add(btn);
        });

        // Subtle border pulse & fade-in
        this.container.setAlpha(0);
        this._tweens.push(
            scene.tweens.add({
                targets: this.container,
                alpha: 1,
                duration: 220,
                ease: 'Power2'
            }),
            scene.tweens.add({
                targets: outerGlow,
                alpha: { from: 0.1, to: 0.28 },
                duration: 1100,
                yoyo: true,
                repeat: -1
            })
        );
    }

    destroy() {
        for (const tw of this._tweens) {
            tw?.stop();
        }
        this._tweens = [];
        this._buttons = [];
        this.container?.destroy(true);
        this.container = null;
    }
}

/**
 * Shared result panel builder for VictoryScene and GameOverScene.
 */
export function renderResultPanel(scene, {
    title,
    titleColor = '#22c55e',
    subtitle = '',
    statsLines = [],
    actions = []
}) {
    const w = GAME_SETTINGS.width;
    const h = GAME_SETTINGS.height;

    scene.cameras.main.setBackgroundColor('#020617');

    for (let i = 0; i < 100; i++) {
        scene.add.circle(
            Phaser.Math.Between(0, w),
            Phaser.Math.Between(0, h),
            Phaser.Math.Between(1, 2),
            0xffffff,
            Phaser.Math.FloatBetween(0.3, 0.9)
        );
    }

    scene.add
        .rectangle(w / 2, h / 2, 540, 440, 0x0f172a, 0.94)
        .setStrokeStyle(2, Phaser.Display.Color.HexStringToColor(titleColor).color, 0.9);

    scene.add
        .text(w / 2, h / 2 - 175, title, {
            fontSize: '30px',
            fontStyle: 'bold',
            color: titleColor
        })
        .setOrigin(0.5);

    if (subtitle) {
        scene.add
            .text(w / 2, h / 2 - 135, subtitle, {
                fontSize: '16px',
                color: '#cbd5e1',
                wordWrap: { width: 480 },
                align: 'center'
            })
            .setOrigin(0.5);
    }

    if (statsLines.length > 0) {
        scene.add
            .text(w / 2, h / 2 - 48, statsLines.join('\n'), {
                fontSize: '16px',
                color: '#f8fafc',
                align: 'center',
                lineSpacing: 7
            })
            .setOrigin(0.5);
    }

    const startY = h / 2 + 52;
    actions.forEach((act, idx) => {
        const btn = scene.add
            .text(w / 2, startY + idx * 44, act.label, {
                fontSize: '15px',
                fontStyle: 'bold',
                color: act.color || '#00e5ff',
                backgroundColor: '#1e293b',
                padding: { x: 20, y: 8 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', () => act.onClick?.());
    });
}
