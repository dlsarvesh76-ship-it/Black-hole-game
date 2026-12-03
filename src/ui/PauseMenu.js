import { GAME_SETTINGS } from '../config/gameSettings.js';

/**
 * Reusable Pause Menu overlay rendered inside GameplayScene.
 */
export class PauseMenu {
    constructor(scene, { onResume, onRestart, onLevelSelect, onMainMenu }) {
        this.scene = scene;
        this.container = scene.add.container(0, 0).setDepth(50).setVisible(false);

        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;

        const backdrop = scene.add.rectangle(w / 2, h / 2, w, h, 0x020617, 0.78).setInteractive();
        const panel = scene.add
            .rectangle(w / 2, h / 2, 340, 320, 0x0f172a, 0.96)
            .setStrokeStyle(2, 0x00e5ff, 0.85);

        const title = scene.add
            .text(w / 2, h / 2 - 115, 'GAME PAUSED', {
                fontSize: '26px',
                fontStyle: 'bold',
                color: '#00e5ff'
            })
            .setOrigin(0.5);

        const buttons = [
            { label: 'RESUME MISSION', y: h / 2 - 45, color: '#22c55e', cb: onResume },
            { label: 'RESTART LEVEL', y: h / 2 + 10, color: '#38bdf8', cb: onRestart },
            { label: 'LEVEL SELECT', y: h / 2 + 65, color: '#cbd5e1', cb: onLevelSelect },
            { label: 'MAIN MENU', y: h / 2 + 120, color: '#f87171', cb: onMainMenu }
        ];

        this.container.add([backdrop, panel, title]);

        for (const btn of buttons) {
            const textObj = scene.add
                .text(w / 2, btn.y, btn.label, {
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: btn.color,
                    backgroundColor: '#1e293b',
                    padding: { x: 18, y: 8 }
                })
                .setOrigin(0.5)
                .setInteractive({ useHandCursor: true });

            textObj.on('pointerover', () => textObj.setAlpha(0.8));
            textObj.on('pointerout', () => textObj.setAlpha(1));
            textObj.on('pointerdown', () => btn.cb?.());
            this.container.add(textObj);
        }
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
