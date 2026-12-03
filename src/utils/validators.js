import { DIFFICULTY_LEVELS, GAME_SETTINGS } from '../config/gameSettings.js';
import {
    LEVEL_DEFAULTS,
    VALID_ENVIRONMENTS,
    VALID_EXIT_TYPES,
    VALID_OBJECTIVE_TYPES
} from '../config/levelSchema.js';
import { deepMerge, isPlainObject } from './helpers.js';

const ABSOLUTE_PATH_REGEX = /^([a-zA-Z]:\\|\/Users\/|\/home\/|file:\/\/)/i;

/**
 * Validates a single level configuration against the engine schema.
 * Returns { valid: boolean, errors: string[], warnings: string[] }.
 */
export function validateLevelConfig(config, existingIds = new Set()) {
    const errors = [];
    const warnings = [];

    if (!isPlainObject(config)) {
        return {
            valid: false,
            errors: ['Level configuration must be a non-null object.'],
            warnings
        };
    }

    // 1. Unique Level ID
    if (typeof config.id !== 'string' || config.id.trim().length === 0) {
        errors.push('Missing or invalid "id": must be a non-empty string.');
    } else if (existingIds.has(config.id)) {
        errors.push(`Duplicate level id "${config.id}": every level must have a unique id.`);
    }

    // 2. Required Level Name
    if (typeof config.name !== 'string' || config.name.trim().length === 0) {
        errors.push('Missing or invalid "name": must be a non-empty string.');
    }

    // 3. Valid Difficulty
    const difficulty = config.difficulty ?? LEVEL_DEFAULTS.difficulty;
    if (!DIFFICULTY_LEVELS.includes(difficulty)) {
        errors.push(
            `Invalid "difficulty" ("${difficulty}"): must be one of ${DIFFICULTY_LEVELS.join(', ')}.`
        );
    }

    // 4. Valid Timer Duration
    const timer = config.timer ?? LEVEL_DEFAULTS.timer;
    if (!isPlainObject(timer)) {
        errors.push('Invalid "timer": must be an object.');
    } else if (timer.enabled !== false) {
        if (typeof timer.duration !== 'number' || !Number.isFinite(timer.duration) || timer.duration <= 0) {
            errors.push('Invalid "timer.duration": must be a positive number when timer is enabled.');
        }
    }

    // 5. Valid Spawn Position
    const spawn = config.playerSpawn ?? LEVEL_DEFAULTS.playerSpawn;
    if (!isPlainObject(spawn)) {
        errors.push('Invalid "playerSpawn": must be an object with numeric x and y.');
    } else {
        const { x, y } = spawn;
        if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > GAME_SETTINGS.width) {
            errors.push(`Invalid "playerSpawn.x" (${x}): must be between 0 and ${GAME_SETTINGS.width}.`);
        }
        if (typeof y !== 'number' || !Number.isFinite(y) || y < 0 || y > GAME_SETTINGS.height) {
            errors.push(`Invalid "playerSpawn.y" (${y}): must be between 0 and ${GAME_SETTINGS.height}.`);
        }
    }

    // 6. Valid Objectives
    if (!Array.isArray(config.objectives) || config.objectives.length === 0) {
        errors.push('Invalid "objectives": must be a non-empty array of objective definitions.');
    } else {
        config.objectives.forEach((obj, idx) => {
            if (!isPlainObject(obj)) {
                errors.push(`Invalid objective at index ${idx}: must be an object.`);
                return;
            }
            if (!VALID_OBJECTIVE_TYPES.includes(obj.type)) {
                errors.push(
                    `Invalid objective type "${obj.type}" at index ${idx}. Allowed: ${VALID_OBJECTIVE_TYPES.join(', ')}.`
                );
            }
            if (
                ['collect_shields', 'survive_duration', 'destroy_obstacles'].includes(obj.type) &&
                (typeof obj.target !== 'number' || !Number.isFinite(obj.target) || obj.target <= 0)
            ) {
                errors.push(`Objective "${obj.type}" at index ${idx} requires a positive numeric "target".`);
            }
        });
    }

    if (config.objectiveMode && !['ALL', 'ANY'].includes(config.objectiveMode)) {
        errors.push(`Invalid "objectiveMode" ("${config.objectiveMode}"): must be "ALL" or "ANY".`);
    }

    // 7. Valid Mechanics
    if (config.mechanics !== undefined) {
        if (!isPlainObject(config.mechanics)) {
            errors.push('Invalid "mechanics": must be an object.');
        } else {
            for (const [mechKey, mechVal] of Object.entries(config.mechanics)) {
                if (!isPlainObject(mechVal)) {
                    errors.push(`Invalid mechanic "${mechKey}": must be an object.`);
                } else if (mechVal.enabled !== undefined && typeof mechVal.enabled !== 'boolean') {
                    errors.push(`Invalid mechanic "${mechKey}.enabled": must be a boolean.`);
                }
            }
        }
    }

    // 8. Valid Environment & Exit
    if (config.environment?.type && !VALID_ENVIRONMENTS.includes(config.environment.type)) {
        warnings.push(
            `Unknown environment.type "${config.environment.type}". Known types: ${VALID_ENVIRONMENTS.join(', ')}.`
        );
    }
    if (config.exit?.type && !VALID_EXIT_TYPES.includes(config.exit.type)) {
        errors.push(
            `Invalid exit.type "${config.exit.type}". Allowed: ${VALID_EXIT_TYPES.join(', ')}.`
        );
    }

    // 9. Valid Asset References (no absolute local filesystem paths)
    const assetStrings = [];
    if (config.background?.textureKey) assetStrings.push(['background.textureKey', config.background.textureKey]);
    if (config.playerSpawn?.shipTextureKey) assetStrings.push(['playerSpawn.shipTextureKey', config.playerSpawn.shipTextureKey]);
    if (config.exit?.textureKey) assetStrings.push(['exit.textureKey', config.exit.textureKey]);
    if (config.obstacles?.textureKey) assetStrings.push(['obstacles.textureKey', config.obstacles.textureKey]);
    if (config.collectibles?.textureKey) assetStrings.push(['collectibles.textureKey', config.collectibles.textureKey]);
    if (isPlainObject(config.assets)) {
        for (const [assetKey, assetVal] of Object.entries(config.assets)) {
            const pathVal = typeof assetVal === 'string' ? assetVal : assetVal?.url;
            if (typeof pathVal === 'string') {
                assetStrings.push([`assets.${assetKey}`, pathVal]);
            } else {
                errors.push(`Invalid asset entry "assets.${assetKey}": must be a URL string or { url, type }.`);
            }
        }
    }

    for (const [field, val] of assetStrings) {
        if (typeof val !== 'string' || val.trim() === '') {
            errors.push(`Invalid asset reference "${field}": must be a non-empty string.`);
        } else if (ABSOLUTE_PATH_REGEX.test(val)) {
            errors.push(`Invalid asset path in "${field}" ("${val}"): hardcoded local filesystem paths are forbidden.`);
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Normalizes a valid level configuration by merging it with LEVEL_DEFAULTS.
 */
export function normalizeLevelConfig(config) {
    return deepMerge(LEVEL_DEFAULTS, config);
}
