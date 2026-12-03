import { GAME_SETTINGS } from '../config/gameSettings.js';
import { findSafeSpawnPoint } from '../utils/helpers.js';

/**
 * Pooled Shield collectibles manager.
 */
export class ShieldManager {
    constructor(scene, config = {}, exclusions = []) {
        this.scene = scene;
        this.config = config;
        this.exclusions = exclusions;
        this.group = scene.physics.add.group();
        this._respawnTimers = new Set();

        const count = config.shieldCount ?? 15;
        const textureKey = config.textureKey || 'shield_default';

        for (let i = 0; i < count; i++) {
            const pt = findSafeSpawnPoint({
                width: GAME_SETTINGS.width,
                height: GAME_SETTINGS.height,
                padding: 48,
                exclusions: this.exclusions
            });
            const shield = this.group.create(pt.x, pt.y, textureKey);
            shield.setDepth(8);
            shield.setCircle(14, 4, 4);
            scene.tweens.add({
                targets: shield,
                scale: { from: 0.9, to: 1.12 },
                duration: 850 + (i % 4) * 120,
                yoyo: true,
                repeat: -1
            });
        }
    }

    collect(shieldSprite) {
        if (!shieldSprite || !shieldSprite.active) return false;
        shieldSprite.disableBody(true, true);

        if (this.config.respawn !== false) {
            const delay = this.config.respawnDelayMs ?? 2500;
            const timer = this.scene.time.delayedCall(delay, () => {
                this._respawnTimers.delete(timer);
                if (!this.scene || !this.group || !shieldSprite.scene) return;
                const pt = findSafeSpawnPoint({
                    width: GAME_SETTINGS.width,
                    height: GAME_SETTINGS.height,
                    padding: 48,
                    exclusions: this.exclusions
                });
                shieldSprite.enableBody(true, pt.x, pt.y, true, true);
            });
            this._respawnTimers.add(timer);
        }

        return true;
    }

    destroy() {
        for (const timer of this._respawnTimers) {
            timer.remove(false);
        }
        this._respawnTimers.clear();
        if (this.group && this.group.children) {
            this.group.clear(true, true);
        }
        this.group = null;
    }
}
