import { GAME_SETTINGS } from '../config/gameSettings.js';

/**
 * Applies resolved difficulty multipliers to a normalized level configuration
 * while keeping gameplay fair and playable.
 */
export class DifficultySystem {
    constructor(difficultyProfile) {
        this.profile = difficultyProfile;
    }

    computeEffectiveParams(levelConfig) {
        const p = this.profile;
        const baseShipSpeed = GAME_SETTINGS.player.baseSpeed;

        const targetShields = Math.max(
            1,
            Math.round((levelConfig.targetShields ?? 10) * (p.shieldTargetMultiplier ?? 1))
        );

        const timerDuration = Math.max(
            15,
            Math.round((levelConfig.timer?.duration ?? 60) * (p.countdownMultiplier ?? 1))
        );

        const staticObstacles = Math.max(
            0,
            Math.round((levelConfig.obstacles?.staticCount ?? 0) * (p.obstacleDensityMultiplier ?? 1))
        );

        const movingObstacles = Math.max(
            0,
            Math.round((levelConfig.obstacles?.movingCount ?? 0) * (p.obstacleDensityMultiplier ?? 1))
        );

        const obstacleSpeed = Math.round(
            (levelConfig.obstacles?.speed ?? 90) * (p.obstacleSpeedMultiplier ?? 1)
        );

        const gravityStrength = Math.round(
            (levelConfig.blackHole?.strength ?? 80) * (p.gravityMultiplier ?? 1)
        );

        const collisionDamage = Math.round(
            (levelConfig.mechanics?.shipHealth?.collisionDamage ?? 34) *
                (p.collisionDamageMultiplier ?? 1)
        );

        return {
            difficultyName: p.name || levelConfig.difficulty,
            shipSpeed: Math.round(baseShipSpeed * (p.shipSpeedMultiplier ?? 1)),
            gravityStrength,
            staticObstacles,
            movingObstacles,
            obstacleSpeed,
            timerDuration,
            targetShields,
            collisionDamage,
            hazardIntensity: p.hazardIntensityMultiplier ?? 1
        };
    }
}
