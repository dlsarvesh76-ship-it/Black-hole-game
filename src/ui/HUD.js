import { GAME_SETTINGS } from '../config/gameSettings.js';
import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';
import { formatTime } from '../utils/helpers.js';

/**
 * In-game Heads-Up Display. Subscribes to EventManager and cleans up on destroy.
 */
export class HUD {
    constructor(scene, { levelConfig, levelNumber, effectiveParams, objectiveSystem, onPause }) {
        this.scene = scene;
        this.objectiveSystem = objectiveSystem;
        this._unsubscribers = [];
        this.elements = [];

        const w = GAME_SETTINGS.width;

        // Top bar backdrop
        const topBar = scene.add
            .rectangle(w / 2, 26, w, 52, 0x020617, 0.78)
            .setDepth(30)
            .setStrokeStyle(1, 0x1e293b, 0.9);
        this.elements.push(topBar);

        // Level title
        const titleLabel = scene.add
            .text(16, 14, `LVL ${levelNumber ?? '?'}: ${levelConfig.name.toUpperCase()}`, {
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#00e5ff'
            })
            .setDepth(31);
        this.elements.push(titleLabel);

        // Difficulty badge
        const diffLabel = scene.add
            .text(16, 32, `Difficulty: ${effectiveParams.difficultyName}`, {
                fontSize: '11px',
                color: '#94a3b8'
            })
            .setDepth(31);
        this.elements.push(diffLabel);

        // Center timer
        this.timerText = scene.add
            .text(
                w / 2,
                26,
                levelConfig.timer?.enabled !== false ? formatTime(effectiveParams.timerDuration) : 'NO LIMIT',
                {
                    fontSize: '22px',
                    fontStyle: 'bold',
                    color: '#f8fafc'
                }
            )
            .setOrigin(0.5)
            .setDepth(31);
        this.elements.push(this.timerText);

        // Pause button
        const pauseBtn = scene.add
            .text(w - 16, 26, '[ PAUSE ]', {
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#cbd5e1',
                backgroundColor: '#1e293b',
                padding: { x: 8, y: 5 }
            })
            .setOrigin(1, 0.5)
            .setDepth(31)
            .setInteractive({ useHandCursor: true });
        pauseBtn.on('pointerdown', () => onPause?.());
        this.elements.push(pauseBtn);

        // Objectives panel (top-left below bar)
        this.objectivesText = scene.add
            .text(16, 62, '', {
                fontSize: '13px',
                color: '#e2e8f0',
                backgroundColor: 'rgba(2, 6, 23, 0.65)',
                padding: { x: 8, y: 6 },
                lineSpacing: 4
            })
            .setDepth(30);
        this.elements.push(this.objectivesText);

        // Health bar (top-right below bar)
        this.healthText = null;
        if (levelConfig.mechanics?.shipHealth?.enabled) {
            this.healthText = scene.add
                .text(w - 16, 62, `HULL: ${levelConfig.mechanics.shipHealth.maxHealth ?? 100}%`, {
                    fontSize: '13px',
                    fontStyle: 'bold',
                    color: '#22c55e',
                    backgroundColor: 'rgba(2, 6, 23, 0.65)',
                    padding: { x: 8, y: 6 }
                })
                .setOrigin(1, 0)
                .setDepth(30);
            this.elements.push(this.healthText);
        }

        this._renderObjectives(objectiveSystem.getObjectivesSnapshot());

        this._unsubscribers.push(
            gameEvents.on(GAME_EVENTS.TIMER_TICK, ({ remaining }) => {
                if (!this.timerText) return;
                this.timerText.setText(formatTime(remaining));
                this.timerText.setColor(remaining <= 10 ? '#f87171' : '#f8fafc');
            }),
            gameEvents.on(GAME_EVENTS.OBJECTIVE_UPDATED, ({ objectives }) => {
                this._renderObjectives(objectives);
            }),
            gameEvents.on(GAME_EVENTS.HEALTH_CHANGED, ({ health, maxHealth }) => {
                if (!this.healthText) return;
                const pct = Math.max(0, Math.round((health / maxHealth) * 100));
                this.healthText.setText(`HULL: ${pct}%`);
                this.healthText.setColor(pct > 50 ? '#22c55e' : pct > 25 ? '#f59e0b' : '#ef4444');
            })
        );
    }

    _renderObjectives(objectives) {
        if (!this.objectivesText) return;
        const lines = objectives.map((o) => `${o.completed ? '[x]' : '[ ]'} ${o.text}`);
        this.objectivesText.setText(lines.join('\n'));
    }

    destroy() {
        for (const unsub of this._unsubscribers) {
            unsub();
        }
        this._unsubscribers = [];
        for (const el of this.elements) {
            el?.destroy();
        }
        this.elements = [];
        this.timerText = null;
        this.objectivesText = null;
        this.healthText = null;
    }
}
