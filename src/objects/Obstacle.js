import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { findSafeSpawnPoint } from '../utils/helpers.js';

/**
 * Static and moving obstacle generator using pooled Arcade Physics groups.
 */
export class ObstacleManager {
    constructor(scene, config = {}, effectiveParams = {}, exclusions = []) {
        this.scene = scene;
        this.config = config;
        this.group = scene.physics.add.group();

        const textureKey = config.textureKey || 'asteroid_default';
        const minScale = config.minScale ?? 0.7;
        const maxScale = config.maxScale ?? 1.3;
        const staticCount = effectiveParams.staticObstacles ?? config.staticCount ?? 0;
        const movingCount = effectiveParams.movingObstacles ?? config.movingCount ?? 0;
        const speed = effectiveParams.obstacleSpeed ?? config.speed ?? 90;

        for (let i = 0; i < staticCount; i++) {
            this._spawnOne(textureKey, minScale, maxScale, 0, exclusions);
        }

        for (let i = 0; i < movingCount; i++) {
            this._spawnOne(textureKey, minScale, maxScale, speed, exclusions);
        }
    }

    _spawnOne(textureKey, minScale, maxScale, speed, exclusions) {
        const pt = findSafeSpawnPoint({
            width: GAME_SETTINGS.width,
            height: GAME_SETTINGS.height,
            padding: 55,
            exclusions
        });
        const obstacle = this.group.create(pt.x, pt.y, textureKey);
        const scale = Phaser.Math.FloatBetween(minScale, maxScale);
        obstacle.setScale(scale);
        obstacle.setDepth(9);
        obstacle.setCircle(18, 6, 6);
        obstacle.setCollideWorldBounds(true);
        obstacle.setBounce(1, 1);

        if (speed > 0) {
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            obstacle.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
            obstacle.setAngularVelocity(Phaser.Math.Between(-90, 90));
        } else {
            obstacle.setImmovable(true);
            obstacle.setAngularVelocity(Phaser.Math.Between(-25, 25));
        }
    }

    getAllSprites() {
        return this.group ? this.group.getChildren() : [];
    }

    destroy() {
        if (this.group && this.group.children) {
            this.group.clear(true, true);
        }
        this.group = null;
    }
}
