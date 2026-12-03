/**
 * Tracks player performance metrics and computes final level scores.
 */
export class ScoreSystem {
    constructor() {
        this.shieldsCollected = 0;
        this.collisions = 0;
        this.obstaclesDestroyed = 0;
        this.bonusPoints = 0;
    }

    addShield(value = 1) {
        this.shieldsCollected += value;
    }

    recordCollision() {
        this.collisions += 1;
    }

    recordObstacleDestroyed() {
        this.obstaclesDestroyed += 1;
        this.bonusPoints += 50;
    }

    addBonus(points) {
        this.bonusPoints += points;
    }

    calculateFinalScore(timeRemaining = 0, difficultyMultiplier = 1) {
        const shieldScore = this.shieldsCollected * 100;
        const timeBonus = Math.max(0, Math.round(timeRemaining * 15));
        const collisionPenalty = this.collisions * 40;
        const raw = Math.max(0, shieldScore + timeBonus + this.bonusPoints - collisionPenalty);
        return Math.round(raw * difficultyMultiplier);
    }
}
