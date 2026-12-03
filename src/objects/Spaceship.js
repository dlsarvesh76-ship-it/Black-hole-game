
import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';

export class Spaceship {
    constructor(scene, {
        x,
        y,
        textureKey = 'ship_default',
        baseSpeed = 270,
        maxHealth = 100
    } = {}) {
        this.scene = scene;
        this.baseSpeed = baseSpeed;
        this.speedMultiplier = 1;
        this.maxHealth = maxHealth;
        this.health = maxHealth;
        this.invulnerableUntil = 0;
        this.frozen = false;

        // Create spaceship
        this.sprite = scene.physics.add.sprite(x, y, textureKey);
        this.sprite.setDepth(12);
        this.sprite.setCollideWorldBounds(true);
        this.sprite.setDamping(true);
        this.sprite.setDrag(0.92);
        this.sprite.setCircle(
            GAME_SETTINGS.player.hitboxRadius,
            8,
            8
        );

        // Keyboard controls
        this.keys = scene.input.keyboard
            ? scene.input.keyboard.addKeys(
                'W,A,S,D,UP,DOWN,LEFT,RIGHT'
            )
            : null;

        // Initialize joystick
        this.createJoystick();

        // Thruster particles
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

    // =====================================
    // MOBILE JOYSTICK INITIALIZATION
    // =====================================

    createJoystick() {
        console.log('JOYSTICK INITIALIZED');

        this.joystickX = 0;
        this.joystickY = 0;
        this.joystickPointerId = null;

        // Force joystick visible for laptop testing
        this.joystickEnabled = true;

        this.joystickRadius = 55;
        this.joystickBaseX = 85;
        this.joystickBaseY = this.scene.scale.height - 100;

        // Create joystick graphics
        this.joystickBase = this.scene.add.graphics();
        this.joystickThumb = this.scene.add.graphics();

        this.joystickBase.setScrollFactor(0);
        this.joystickThumb.setScrollFactor(0);

        this.joystickBase.setDepth(1000);
        this.joystickThumb.setDepth(1001);

        this.joystickBase.setVisible(true);
        this.joystickThumb.setVisible(true);

        this.drawJoystick();

        // Pointer down
        this._onJoystickPointerDown = (pointer) => {
            if (!this.joystickEnabled) return;
            if (this.frozen) return;
            if (this.joystickPointerId !== null) return;

            const dx = pointer.x - this.joystickBaseX;
            const dy = pointer.y - this.joystickBaseY;

            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance <= this.joystickRadius * 1.5) {
                this.joystickPointerId = pointer.id;
                this.updateJoystick(pointer);
            }
        };

        // Pointer movement
        this._onJoystickPointerMove = (pointer) => {
            if (pointer.id === this.joystickPointerId) {
                this.updateJoystick(pointer);
            }
        };

        // Pointer release
        this._onJoystickPointerUp = (pointer) => {
            if (pointer.id === this.joystickPointerId) {
                this.joystickPointerId = null;
                this.joystickX = 0;
                this.joystickY = 0;

                this.drawJoystick();
            }
        };

        // Register input events
        this.scene.input.on(
            'pointerdown',
            this._onJoystickPointerDown
        );

        this.scene.input.on(
            'pointermove',
            this._onJoystickPointerMove
        );

        this.scene.input.on(
            'pointerup',
            this._onJoystickPointerUp
        );

        this.scene.input.on(
            'pointerupoutside',
            this._onJoystickPointerUp
        );

        // Handle screen resizing
        this._onJoystickResize = (gameSize) => {
            this.joystickBaseY = gameSize.height - 100;
            this.drawJoystick();
        };

        this.scene.scale.on(
            'resize',
            this._onJoystickResize
        );
    }

    // =====================================
    // UPDATE JOYSTICK POSITION
    // =====================================

    updateJoystick(pointer) {
        if (this.frozen) return;

        let dx = pointer.x - this.joystickBaseX;
        let dy = pointer.y - this.joystickBaseY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > this.joystickRadius) {
            const scale = this.joystickRadius / distance;
            dx *= scale;
            dy *= scale;
        }

        this.joystickX = dx / this.joystickRadius;
        this.joystickY = dy / this.joystickRadius;

        this.drawJoystick();
    }

    // =====================================
    // DRAW JOYSTICK
    // =====================================

    drawJoystick() {
        if (!this.joystickBase || !this.joystickThumb) return;

        const x = this.joystickBaseX;
        const y = this.joystickBaseY;

        // Joystick base
        this.joystickBase.clear();

        this.joystickBase.fillStyle(0x071426, 0.75);
        this.joystickBase.fillCircle(
            x,
            y,
            this.joystickRadius
        );

        this.joystickBase.lineStyle(3, 0x00e5ff, 1);
        this.joystickBase.strokeCircle(
            x,
            y,
            this.joystickRadius
        );

        // Joystick thumb
        const thumbX = x + this.joystickX * this.joystickRadius;
        const thumbY = y + this.joystickY * this.joystickRadius;

        this.joystickThumb.clear();

        this.joystickThumb.fillStyle(0x00e5ff, 0.9);
        this.joystickThumb.fillCircle(
            thumbX,
            thumbY,
            23
        );

        this.joystickThumb.lineStyle(2, 0xffffff, 1);
        this.joystickThumb.strokeCircle(
            thumbX,
            thumbY,
            23
        );
    }

    // =====================================
    // GAME METHODS
    // =====================================

    applySpeedMultiplier(multiplier) {
        this.speedMultiplier = multiplier;
    }

    isInvulnerable(now) {
        return now < this.invulnerableUntil;
    }

    takeDamage(amount, now) {
        if (this.isInvulnerable(now)) {
            return {
                hit: false,
                health: this.health
            };
        }

        this.invulnerableUntil =
            now + GAME_SETTINGS.player.invulnerabilityMs;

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

        return {
            hit: true,
            health: this.health
        };
    }

    freeze() {
        this.frozen = true;

        this.joystickX = 0;
        this.joystickY = 0;
        this.joystickPointerId = null;

        this.drawJoystick();

        if (this.thruster) {
            this.thruster.emitting = false;
        }

        if (this.sprite?.body) {
            this.sprite.body.setVelocity(0, 0);
            this.sprite.body.setAcceleration(0, 0);
        }
    }

    // =====================================
    // SPACESHIP MOVEMENT
    // =====================================

    update(gravityPull = { ax: 0, ay: 0 }) {
        if (this.frozen || !this.sprite?.body) return;

        let x = 0;
        let y = 0;

        // Keyboard movement
        if (this.keys?.LEFT?.isDown || this.keys?.A?.isDown) x -= 1;
        if (this.keys?.RIGHT?.isDown || this.keys?.D?.isDown) x += 1;
        if (this.keys?.UP?.isDown || this.keys?.W?.isDown) y -= 1;
        if (this.keys?.DOWN?.isDown || this.keys?.S?.isDown) y += 1;

        // Joystick movement
        x += this.joystickX;
        y += this.joystickY;

        const dir = new Phaser.Math.Vector2(x, y);
        const speed = this.baseSpeed * this.speedMultiplier;

        if (dir.lengthSq() > 0) {
            dir.normalize();

            this.sprite.body.setVelocity(
                dir.x * speed + gravityPull.ax * 0.45,
                dir.y * speed + gravityPull.ay * 0.45
            );

            this.sprite.setRotation(
                Math.atan2(dir.y, dir.x) + Math.PI / 2
            );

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

    // =====================================
    // CLEANUP
    // =====================================

    destroy() {
        // Remove input listeners
        this.scene.input.off(
            'pointerdown',
            this._onJoystickPointerDown
        );

        this.scene.input.off(
            'pointermove',
            this._onJoystickPointerMove
        );

        this.scene.input.off(
            'pointerup',
            this._onJoystickPointerUp
        );

        this.scene.input.off(
            'pointerupoutside',
            this._onJoystickPointerUp
        );

        // Remove resize listener
        this.scene.scale.off(
            'resize',
            this._onJoystickResize
        );

        // Destroy joystick
        this.joystickBase?.destroy();
        this.joystickThumb?.destroy();

        // Destroy thruster
        if (this.thruster) {
            this.thruster.destroy();
            this.thruster = null;
        }

        // Destroy spaceship
        if (this.sprite) {
            this.sprite.destroy();
            this.sprite = null;
        }
    }
}
