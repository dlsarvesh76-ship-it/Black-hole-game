import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';

/**
 * Player-controlled spaceship with arcade physics, thruster particles,
 * invulnerability frames, and optional hull health.
 */
export class Spaceship {
    constructor(scene, { x, y, textureKey = 'ship_default', baseSpeed = 270, maxHealth = 100 } = {}) {
        this.scene = scene;
        this.baseSpeed = baseSpeed;
        this.speedMultiplier = 1;
        this.maxHealth = maxHealth;
        this.health = maxHealth;
        this.invulnerableUntil = 0;
        this.frozen = false;

        this.sprite = scene.physics.add.sprite(x, y, textureKey);
        this.sprite.setDepth(12);
        this.sprite.setCollideWorldBounds(true);
        this.sprite.setDamping(true);
        this.sprite.setDrag(0.92);
        this.sprite.setCircle(GAME_SETTINGS.player.hitboxRadius, 8, 8);

        this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');

        this.thruster = scene.add.particles(0, 0, 'particle_glow', {
            speed: { min: 20, max: 60 },
            scale: { start: 0.7, end: 0 },
            alpha: { start: 0.7, end: 0 },
            tint: [0x00e5ff, 0x38bdf8, 0xffffff],
            lifespan: 260,
            frequency: 35,
            emitting: false
        });
        this.thruster.setDepth(11);
    }

    applySpeedMultiplier(multiplier) {
        this.speedMultiplier = multiplier;
    }

    isInvulnerable(now) {
        return now < this.invulnerableUntil;
    }

    takeDamage(amount, now) {
        if (this.isInvulnerable(now)) return { hit: false, health: this.health };

        this.invulnerableUntil = now + GAME_SETTINGS.player.invulnerabilityMs;
        this.health = Math.max(0, this.health - amount);

        this.scene.tweens.add({
            targets: this.sprite,
            alpha: { from: 0.3, to: 1 },
            duration: 120,
            repeat: 4
        });

        gameEvents.emit(GAME_EVENTS.HEALTH_CHANGED, {
            health: this.health,
            maxHealth: this.maxHealth
        });

        return { hit: true, health: this.health };
    }

    freeze() {
        this.frozen = true;
        if (this.thruster) this.thruster.emitting = false;
        if (this.sprite?.body) {
            this.sprite.body.setVelocity(0, 0);
            this.sprite.body.setAcceleration(0, 0);
        }
    }

    update(gravityPull = { ax: 0, ay: 0 }) {
        if (this.frozen || !this.sprite?.body) return;

        let x = 0;
        let y = 0;

        if (this.keys.LEFT.isDown || this.keys.A.isDown) x -= 1;
        if (this.keys.RIGHT.isDown || this.keys.D.isDown) x += 1;
        if (this.keys.UP.isDown || this.keys.W.isDown) y -= 1;
        if (this.keys.DOWN.isDown || this.keys.S.isDown) y += 1;

        const dir = new Phaser.Math.Vector2(x, y);
        const speed = this.baseSpeed * this.speedMultiplier;

        if (dir.lengthSq() > 0) {
            dir.normalize();
            this.sprite.body.setVelocity(
                dir.x * speed + gravityPull.ax * 0.45,
                dir.y * speed + gravityPull.ay * 0.45
            );
            this.sprite.setRotation(Math.atan2(dir.y, dir.x) + Math.PI / 2);

            if (this.thruster) {
                const backX = this.sprite.x - dir.x * 18;
                const backY = this.sprite.y - dir.y * 18;
                this.thruster.setPosition(backX, backY);
                this.thruster.emitting = true;
            }
        } else {
            this.sprite.body.velocity.x += gravityPull.ax * 0.035;
            this.sprite.body.velocity.y += gravityPull.ay * 0.035;
            if (this.thruster) {
                this.thruster.emitting = false;
            }
        }
    }

    destroy() {
        if (this.thruster) {
            this.thruster.destroy();
            this.thruster = null;
        }
        if (this.sprite) {
            this.sprite.destroy();
            this.sprite = null;
        }
    }
}
