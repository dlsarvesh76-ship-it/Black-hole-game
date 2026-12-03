import { formatTime } from '../utils/helpers.js';

/**
 * Visual and interactive Black Hole entity with glowing purple/blue accretion rings,
 * optional inner countdown display, and failure suction animation.
 */
export class BlackHole {
    constructor(scene, config = {}) {
        this.scene = scene;
        this.x = config.x ?? 450;
        this.y = config.y ?? 300;
        this.radius = config.radius ?? 52;
        this.colorPrimary = config.colorPrimary ?? 0x7c3aed;
        this.colorSecondary = config.colorSecondary ?? 0x2563eb;
        this.displayInside = Boolean(config.displayCountdownInside);

        this.container = scene.add.container(this.x, this.y).setDepth(4);

        // Outer glowing aura
        this.outerGlow = scene.add.circle(0, 0, this.radius * 1.9, this.colorSecondary, 0.14);
        this.midGlow = scene.add.circle(0, 0, this.radius * 1.45, this.colorPrimary, 0.25);

        // Rotating accretion rings
        this.ringOuter = scene.add
            .ellipse(0, 0, this.radius * 2.9, this.radius * 1.25, this.colorPrimary, 0)
            .setStrokeStyle(3, this.colorPrimary, 0.75);
        this.ringInner = scene.add
            .ellipse(0, 0, this.radius * 2.2, this.radius * 0.95, this.colorSecondary, 0)
            .setStrokeStyle(2.5, this.colorSecondary, 0.85);

        // Event horizon core
        this.core = scene.add
            .circle(0, 0, this.radius * 0.85, 0x020108, 1)
            .setStrokeStyle(3, 0xa855f7, 0.95);

        this.container.add([this.outerGlow, this.midGlow, this.ringOuter, this.ringInner, this.core]);

        if (this.displayInside) {
            this.countdownText = scene.add
                .text(0, 0, '00:00', {
                    fontSize: '20px',
                    fontStyle: 'bold',
                    color: '#e0f2fe',
                    stroke: '#312e81',
                    strokeThickness: 4
                })
                .setOrigin(0.5);
            this.container.add(this.countdownText);
        } else {
            this.countdownText = null;
        }

        this._tweens = [
            scene.tweens.add({
                targets: this.ringOuter,
                angle: 360,
                duration: 5000,
                repeat: -1
            }),
            scene.tweens.add({
                targets: this.ringInner,
                angle: -360,
                duration: 3600,
                repeat: -1
            }),
            scene.tweens.add({
                targets: [this.outerGlow, this.midGlow],
                scale: { from: 0.95, to: 1.08 },
                duration: 1800,
                yoyo: true,
                repeat: -1
            })
        ];
    }

    updateCountdown(secondsRemaining) {
        if (!this.countdownText) return;
        this.countdownText.setText(formatTime(secondsRemaining));
        if (secondsRemaining <= 10) {
            this.countdownText.setColor('#f87171');
        }
    }

    /**
     * Pulls the spaceship and nearby obstacles into the black hole core on failure.
     */
    playSuctionAnimation(targets = [], onComplete = () => {}) {
        const validTargets = targets.filter((t) => t && t.active !== false);
        if (validTargets.length === 0) {
            onComplete();
            return;
        }

        let completed = false;
        this.scene.tweens.add({
            targets: validTargets,
            x: this.x,
            y: this.y,
            scale: 0.05,
            angle: 540,
            alpha: 0.1,
            duration: 950,
            ease: 'Cubic.easeIn',
            onComplete: () => {
                if (!completed) {
                    completed = true;
                    onComplete();
                }
            }
        });
    }

    destroy() {
        for (const tw of this._tweens) {
            tw?.stop();
        }
        this._tweens = [];
        if (this.container) {
            this.container.destroy(true);
            this.container = null;
        }
    }
}
