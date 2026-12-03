import { DIFFICULTY_PRESETS, GAME_SETTINGS } from '../config/gameSettings.js';

/**
 * Scalable, paginated Level Selection UI.
 * Dynamically renders all registered levels without hardcoding level counts.
 */
export class LevelSelection {
    constructor(scene, {
        levelManager,
        progressManager,
        includeUnpublished = false,
        onSelectLevel,
        onBack
    }) {
        this.scene = scene;
        this.levelManager = levelManager;
        this.progressManager = progressManager;
        this.includeUnpublished = includeUnpublished;
        this.onSelectLevel = onSelectLevel;
        this.onBack = onBack;

        this.page = 0;
        this.perPage = GAME_SETTINGS.levelsPerPage || 6;
        this.container = scene.add.container(0, 0).setDepth(15).setVisible(false);
        this.cardsContainer = scene.add.container(0, 0);

        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;

        const title = scene.add
            .text(w / 2, 48, 'SELECT MISSION', {
                fontSize: '32px',
                fontStyle: 'bold',
                color: '#00e5ff'
            })
            .setOrigin(0.5);

        this.pageLabel = scene.add
            .text(w / 2, h - 55, '', {
                fontSize: '14px',
                color: '#cbd5e1'
            })
            .setOrigin(0.5);

        this.prevBtn = this._createNavBtn(w / 2 - 150, h - 55, '< PREV', () => {
            if (this.page > 0) {
                this.page -= 1;
                this.render();
            }
        });

        this.nextBtn = this._createNavBtn(w / 2 + 150, h - 55, 'NEXT >', () => {
            const totalPages = this._getTotalPages();
            if (this.page + 1 < totalPages) {
                this.page += 1;
                this.render();
            }
        });

        const backBtn = this._createNavBtn(85, 48, '< BACK', () => this.onBack?.());

        this.container.add([title, this.cardsContainer, this.pageLabel, this.prevBtn, this.nextBtn, backBtn]);
        this.render();
    }

    _createNavBtn(x, y, label, onClick) {
        const btn = this.scene.add
            .text(x, y, label, {
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#e2e8f0',
                backgroundColor: '#1e293b',
                padding: { x: 14, y: 7 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => btn.setAlpha(0.8));
        btn.on('pointerout', () => btn.setAlpha(1));
        btn.on('pointerdown', onClick);
        return btn;
    }

    _getLevels() {
        return this.levelManager.getAvailableLevels({
            includeUnpublished: this.includeUnpublished
        });
    }

    _getTotalPages() {
        const count = this._getLevels().length;
        return Math.max(1, Math.ceil(count / this.perPage));
    }

    render() {
        this.cardsContainer.removeAll(true);
        const levels = this._getLevels();
        const totalPages = this._getTotalPages();
        this.page = Math.min(this.page, totalPages - 1);

        const start = this.page * this.perPage;
        const pageLevels = levels.slice(start, start + this.perPage);

        const cols = 3;
        const cardW = 250;
        const cardH = 175;
        const gapX = 24;
        const gapY = 22;
        const startX = GAME_SETTINGS.width / 2 - cardW - gapX;
        const startY = 185;

        pageLevels.forEach((lvl, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cx = startX + col * (cardW + gapX);
            const cy = startY + row * (cardH + gapY);

            const unlocked = this.progressManager.isLevelUnlocked(lvl.id) || lvl.published === false;
            const completed = this.progressManager.isLevelCompleted(lvl.id);
            const stats = this.progressManager.getLevelStats(lvl.id);
            const diffColor = DIFFICULTY_PRESETS[lvl.difficulty]?.color || '#00e5ff';

            const borderColor = completed ? 0x22c55e : unlocked ? 0x00e5ff : 0x334155;
            const bg = this.scene.add
                .rectangle(cx, cy, cardW, cardH, unlocked ? 0x0f172a : 0x090d16, 0.94)
                .setStrokeStyle(2, borderColor, unlocked ? 0.9 : 0.5);

            const levelNum = start + idx + 1;
            const badgeText = completed ? 'COMPLETED' : unlocked ? 'UNLOCKED' : 'LOCKED';
            const badgeColor = completed ? '#22c55e' : unlocked ? '#38bdf8' : '#64748b';

            const numLabel = this.scene.add
                .text(cx - cardW / 2 + 14, cy - cardH / 2 + 12, `LEVEL ${levelNum}`, {
                    fontSize: '12px',
                    fontStyle: 'bold',
                    color: '#94a3b8'
                });

            const statusLabel = this.scene.add
                .text(cx + cardW / 2 - 14, cy - cardH / 2 + 12, badgeText, {
                    fontSize: '11px',
                    fontStyle: 'bold',
                    color: badgeColor
                })
                .setOrigin(1, 0);

            const nameLabel = this.scene.add
                .text(cx, cy - 22, lvl.name, {
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: unlocked ? '#f8fafc' : '#64748b',
                    wordWrap: { width: cardW - 24 },
                    align: 'center'
                })
                .setOrigin(0.5);

            const diffLabel = this.scene.add
                .text(cx, cy + 16, `Difficulty: ${lvl.difficulty}`, {
                    fontSize: '12px',
                    fontStyle: 'bold',
                    color: unlocked ? diffColor : '#475569'
                })
                .setOrigin(0.5);

            const scoreText = stats
                ? `Best Score: ${stats.bestScore}`
                : unlocked
                ? `Target Shields: ${lvl.targetShields}`
                : 'Complete previous level';

            const metaLabel = this.scene.add
                .text(cx, cy + 44, scoreText, {
                    fontSize: '12px',
                    color: '#cbd5e1'
                })
                .setOrigin(0.5);

            const actionLabel = this.scene.add
                .text(cx, cy + 68, unlocked ? (completed ? 'REPLAY' : 'PLAY') : 'LOCKED', {
                    fontSize: '12px',
                    fontStyle: 'bold',
                    color: unlocked ? '#00e5ff' : '#475569'
                })
                .setOrigin(0.5);

            if (unlocked) {
                bg.setInteractive({ useHandCursor: true });
                bg.on('pointerover', () => bg.setFillStyle(0x1e293b, 0.98));
                bg.on('pointerout', () => bg.setFillStyle(0x0f172a, 0.94));
                bg.on('pointerdown', () => this.onSelectLevel?.(lvl.id));
            }

            this.cardsContainer.add([bg, numLabel, statusLabel, nameLabel, diffLabel, metaLabel, actionLabel]);
        });

        this.pageLabel.setText(`Page ${this.page + 1} of ${totalPages} (${levels.length} levels)`);
        this.prevBtn.setAlpha(this.page > 0 ? 1 : 0.35);
        this.nextBtn.setAlpha(this.page + 1 < totalPages ? 1 : 0.35);
    }

    show() {
        this.render();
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
