import { GAME_SETTINGS } from '../config/gameSettings.js';
import { deepMerge } from '../utils/helpers.js';

function createDefaultSaveData() {
    return {
        version: 1,
        unlockedLevelIds: [],
        highestUnlockedLevelId: null,
        lastPlayedLevelId: null,
        completedLevels: {},
        totalShieldPoints: 0,
        settings: {
            ...GAME_SETTINGS.audio,
            difficultyOverride: null
        }
    };
}

function resolveStorage(customStorage) {
    if (customStorage) return customStorage;
    try {
        if (typeof window !== 'undefined' && window.localStorage) {
            return window.localStorage;
        }
    } catch {
        // Ignore storage access errors in restricted contexts
    }
    return null;
}

/**
 * Handles reading, writing, and resetting persistent player data in LocalStorage.
 */
export class SaveManager {
    constructor(storageKey = GAME_SETTINGS.storageKey, storageAdapter = null) {
        this.storageKey = storageKey;
        this.storage = resolveStorage(storageAdapter);
        this.data = this.load();
    }

    load() {
        const defaults = createDefaultSaveData();
        if (!this.storage) return defaults;

        try {
            const raw = this.storage.getItem(this.storageKey);
            if (!raw) return defaults;
            const parsed = JSON.parse(raw);
            return deepMerge(defaults, parsed);
        } catch (err) {
            console.warn('[SaveManager] Failed to parse save data, using defaults:', err);
            return defaults;
        }
    }

    save() {
        if (!this.storage) return false;
        try {
            this.storage.setItem(this.storageKey, JSON.stringify(this.data));
            return true;
        } catch (err) {
            console.warn('[SaveManager] Failed to persist save data:', err);
            return false;
        }
    }

    getData() {
        return this.data;
    }

    getSettings() {
        return this.data.settings;
    }

    updateSettings(partialSettings) {
        this.data.settings = {
            ...this.data.settings,
            ...partialSettings
        };
        this.save();
        return this.data.settings;
    }

    resetProgress() {
        const currentSettings = { ...this.data.settings };
        this.data = createDefaultSaveData();
        this.data.settings = currentSettings;
        this.save();
        return this.data;
    }
}
