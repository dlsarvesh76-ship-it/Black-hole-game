import { distanceBetween } from '../utils/helpers.js';

/**
 * Pure gravitational physics calculator for Black Hole attraction and capture.
 */
export class GravitySystem {
    constructor({
        enabled = true,
        x = 450,
        y = 300,
        strength = 80,
        pullRadius = 480,
        captureRadius = 34,
        increaseOverTime = false,
        growthRate = 1.5
    } = {}) {
        this.enabled = enabled;
        this.x = x;
        this.y = y;
        this.baseStrength = strength;
        this.currentStrength = strength;
        this.pullRadius = pullRadius;
        this.captureRadius = captureRadius;
        this.increaseOverTime = increaseOverTime;
        this.growthRate = growthRate;
    }

    update(deltaMs) {
        if (!this.enabled) return;
        if (this.increaseOverTime) {
            this.currentStrength += this.growthRate * (deltaMs / 1000);
        }
    }

    /**
     * Computes gravitational acceleration vector (ax, ay) on a body at (bodyX, bodyY).
     */
    computePullVector(bodyX, bodyY) {
        if (!this.enabled) return { ax: 0, ay: 0, distance: Infinity };

        const dx = this.x - bodyX;
        const dy = this.y - bodyY;
        const distance = Math.hypot(dx, dy);

        if (distance < 1 || distance > this.pullRadius) {
            return { ax: 0, ay: 0, distance };
        }

        // Smooth inverse-distance falloff scaled for arcade playability
        const falloff = 1 - distance / this.pullRadius;
        const magnitude = this.currentStrength * (0.45 + 1.15 * falloff);
        return {
            ax: (dx / distance) * magnitude,
            ay: (dy / distance) * magnitude,
            distance
        };
    }

    isCaptured(bodyX, bodyY) {
        if (!this.enabled) return false;
        return distanceBetween(bodyX, bodyY, this.x, this.y) <= this.captureRadius;
    }
}
