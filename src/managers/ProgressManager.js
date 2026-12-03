import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';

/**
 * Manages player progression, level unlocking, best scores, and Shield totals.
 */
export class ProgressManager {
    constructor(saveManager, levelManager) {
        this.saveManager = saveManager;
        this.levelManager = levelManager;
        this.ensureInitialUnlock();
    }

    ensureInitialUnlock() {
        const levels = this.levelManager.getAvailableLevels();
        if (levels.length === 0) return;

        const data = this.saveManager.getData();
        const firstId = levels[0].id;
        if (!Array.isArray(data.unlockedLevelIds)) {
            data.unlockedLevelIds = [];
        }
        if (!data.unlockedLevelIds.includes(firstId)) {
            data.unlockedLevelIds.push(firstId);
        }
        if (!data.highestUnlockedLevelId) {
            data.highestUnlockedLevelId = firstId;
        }
        this.saveManager.save();
    }

    isLevelUnlocked(levelId) {
        const levels = this.levelManager.getAvailableLevels();
        if (levels.length > 0 && levels[0].id === levelId) return true;
        const data = this.saveManager.getData();
        return data.unlockedLevelIds.includes(levelId);
    }

    isLevelCompleted(levelId) {
        const data = this.saveManager.getData();
        return Boolean(data.completedLevels[levelId]);
    }

    getLevelStats(levelId) {
        const data = this.saveManager.getData();
        return data.completedLevels[levelId] ?? null;
    }

    getTotalShieldPoints() {
        return this.saveManager.getData().totalShieldPoints || 0;
    }

    getContinueLevelId() {
        const data = this.saveManager.getData();
        const levels = this.levelManager.getAvailableLevels();
        if (levels.length === 0) return null;

        if (data.lastPlayedLevelId && this.levelManager.hasLevel(data.lastPlayedLevelId)) {
            return data.lastPlayedLevelId;
        }
        if (data.highestUnlockedLevelId && this.levelManager.hasLevel(data.highestUnlockedLevelId)) {
            return data.highestUnlockedLevelId;
        }
        return levels[0].id;
    }

    markLevelPlayed(levelId) {
        const data = this.saveManager.getData();
        data.lastPlayedLevelId = levelId;
        this.saveManager.save();
    }

    recordLevelCompletion(levelId, { score = 0, shieldsCollected = 0, timeRemaining = 0 } = {}) {
        const data = this.saveManager.getData();
        const existing = data.completedLevels[levelId];

        data.completedLevels[levelId] = {
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            bestTimeRemaining: Math.max(existing?.bestTimeRemaining ?? 0, timeRemaining),
            bestShields: Math.max(existing?.bestShields ?? 0, shieldsCollected),
            completions: (existing?.completions ?? 0) + 1,
            lastPlayedAt: new Date().toISOString()
        };

        data.totalShieldPoints = (data.totalShieldPoints || 0) + shieldsCollected;

        const nextLevel = this.levelManager.getNextLevel(levelId);
        let unlockedNextId = null;
        if (nextLevel) {
            unlockedNextId = nextLevel.id;
            if (!data.unlockedLevelIds.includes(unlockedNextId)) {
                data.unlockedLevelIds.push(unlockedNextId);
            }
            data.highestUnlockedLevelId = unlockedNextId;
            data.lastPlayedLevelId = unlockedNextId;
        } else {
            data.lastPlayedLevelId = levelId;
        }

        this.saveManager.save();
        gameEvents.emit(GAME_EVENTS.PROGRESS_UPDATED, {
            levelId,
            unlockedNextId,
            totalShieldPoints: data.totalShieldPoints
        });

        return {
            stats: data.completedLevels[levelId],
            unlockedNextId
        };
    }

    resetProgress() {
        this.saveManager.resetProgress();
        this.ensureInitialUnlock();
        gameEvents.emit(GAME_EVENTS.PROGRESS_UPDATED, { reset: true });
    }
}
