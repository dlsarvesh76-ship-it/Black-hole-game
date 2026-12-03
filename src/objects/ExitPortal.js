/**
 * Exit destination object (Portal or Earth) that unlocks once prerequisite objectives are met.
 */
export class ExitPortal {
    constructor(scene, config = {}) {
        this.scene = scene;
        this.x = config.x ?? 800;
        this.y = config.y ?? 300;
        this.type = config.type ?? 'portal';
        this.requireObjectives = config.requireObjectivesBeforeOpen !== false;
        this.isOpen = !this.requireObjectives;

        const defaultKey = this.type === 'earth' ? 'earth_destination' : 'portal_default';
        const textureKey = config.textureKey || defaultKey;

        this.sprite = scene.physics.add.sprite(this.x, this.y, textureKey).setDepth(7);
        this.sprite.setCircle(this.type === 'earth' ? 36 : 30, 8, 8);
        this.sprite.body.setImmovable(true);

        const defaultLabel = this.type === 'earth' ? 'EARTH' : 'EXIT PORTAL';
        this.labelText = scene.add
            .text(this.x, this.y + 52, config.label || defaultLabel, {
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#94a3b8'
            })
            .setOrigin(0.5)
            .setDepth(8);

        this.statusText = scene.add
            .text(this.x, this.y - 50, this.isOpen ? 'OPEN' : 'LOCKED', {
                fontSize: '11px',
                fontStyle: 'bold',
                color: this.isOpen ? '#22c55e' : '#f59e0b'
            })
            .setOrigin(0.5)
            .setDepth(8);

        this._pulseTween = scene.tweens.add({
            targets: this.sprite,
            angle: this.type === 'earth' ? 0 : 360,
            scale: { from: 0.95, to: 1.05 },
            duration: this.type === 'earth' ? 2200 : 4000,
            yoyo: this.type === 'earth',
            repeat: -1
        });

        this._applyVisualState();
    }

    setOpen(open) {
        if (this.isOpen === open) return;
        this.isOpen = open;
        this._applyVisualState();
    }

    _applyVisualState() {
        if (!this.sprite) return;
        if (this.isOpen) {
            this.sprite.setAlpha(1);
            this.sprite.clearTint();
            this.statusText.setText('READY!');
            this.statusText.setColor('#22c55e');
            this.labelText.setColor('#e0f2fe');
        } else {
            this.sprite.setAlpha(0.45);
            this.sprite.setTint(0x64748b);
            this.statusText.setText('LOCKED');
            this.statusText.setColor('#f59e0b');
            this.labelText.setColor('#94a3b8');
        }
    }

    destroy() {
        if (this._pulseTween) {
            this._pulseTween.stop();
            this._pulseTween = null;
        }
        this.sprite?.destroy();
        this.labelText?.destroy();
        this.statusText?.destroy();
    }
}
