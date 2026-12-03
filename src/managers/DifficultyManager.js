import { DIFFICULTY_LEVELS, DIFFICULTY_PRESETS } from '../config/gameSettings.js';
import { deepMerge } from '../utils/helpers.js';

/**
 * Resolves effective gameplay difficulty multipliers for a level configuration.
 */
export class DifficultyManager {
    constructor(saveManager = null) {
        this.saveManager = saveManager;
    }

    getAvailableDifficulties() {
        return [...DIFFICULTY_LEVELS];
    }

    resolveForLevel(levelConfig, explicitDifficulty = null) {
        const userOverride = this.saveManager?.getSettings()?.difficultyOverride || null;
        const difficultyName =
            explicitDifficulty ||
            userOverride ||
            levelConfig.difficulty ||
            'Medium';

        const basePreset = DIFFICULTY_PRESETS[difficultyName] || DIFFICULTY_PRESETS.Medium;
        const levelOverrides = levelConfig.difficultyOverrides || {};

        return deepMerge(basePreset, levelOverrides, { name: difficultyName });
    }
}
