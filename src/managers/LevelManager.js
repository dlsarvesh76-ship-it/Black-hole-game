import { normalizeLevelConfig, validateLevelConfig } from '../utils/validators.js';

/**
 * Central registry and lifecycle manager for all data-driven levels.
 * Uses stable level IDs rather than hardcoded array indices.
 */
export class LevelManager {
    constructor(levelConfigs = []) {
        this._levels = new Map();
        this._invalidLevels = [];
        this.registerLevels(levelConfigs);
    }

    registerLevels(levelConfigs = []) {
        for (const rawConfig of levelConfigs) {
            this.registerLevel(rawConfig);
        }
    }

    registerLevel(rawConfig) {
        const seenIds = new Set(this._levels.keys());
        const validation = validateLevelConfig(rawConfig, seenIds);

        if (!validation.valid) {
            const idLabel = rawConfig?.id || '(unknown-id)';
            console.error(
                `[LevelManager] Rejected invalid level "${idLabel}":\n - ${validation.errors.join('\n - ')}`
            );
            this._invalidLevels.push({
                id: idLabel,
                errors: validation.errors,
                warnings: validation.warnings,
                raw: rawConfig
            });
            return { success: false, errors: validation.errors, warnings: validation.warnings };
        }

        if (validation.warnings.length > 0) {
            console.warn(
                `[LevelManager] Warnings for level "${rawConfig.id}":\n - ${validation.warnings.join('\n - ')}`
            );
        }

        const normalized = normalizeLevelConfig(rawConfig);
        this._levels.set(normalized.id, normalized);
        return { success: true, level: normalized, warnings: validation.warnings };
    }

    getAvailableLevels({ includeUnpublished = false } = {}) {
        const list = Array.from(this._levels.values()).filter(
            (lvl) => includeUnpublished || lvl.published !== false
        );
        return list.sort((a, b) => {
            if ((a.order ?? 999) !== (b.order ?? 999)) {
                return (a.order ?? 999) - (b.order ?? 999);
            }
            return a.id.localeCompare(b.id);
        });
    }

    getLevelById(levelId) {
        return this._levels.get(levelId) ?? null;
    }

    hasLevel(levelId, options = {}) {
        const level = this.getLevelById(levelId);
        if (!level) return false;
        if (!options.includeUnpublished && level.published === false) return false;
        return true;
    }

    getLevelNumber(levelId, options = {}) {
        const levels = this.getAvailableLevels(options);
        const idx = levels.findIndex((lvl) => lvl.id === levelId);
        return idx >= 0 ? idx + 1 : null;
    }

    getNextLevel(currentLevelId, options = {}) {
        const levels = this.getAvailableLevels(options);
        const idx = levels.findIndex((lvl) => lvl.id === currentLevelId);
        if (idx === -1 || idx + 1 >= levels.length) {
            return null;
        }
        return levels[idx + 1];
    }

    getInvalidLevels() {
        return [...this._invalidLevels];
    }

    loadLevel(levelId) {
        const level = this.getLevelById(levelId);
        if (!level) {
            const invalidMatch = this._invalidLevels.find((entry) => entry.id === levelId);
            if (invalidMatch) {
                return {
                    ok: false,
                    error: `Level "${levelId}" failed validation: ${invalidMatch.errors.join('; ')}`
                };
            }
            return {
                ok: false,
                error: `Level "${levelId}" was not found in the level registry.`
            };
        }
        return { ok: true, level };
    }
}
