/**
 * Central service locator & runtime state registry for managers and plugins.
 */
class GameRegistry {
    constructor() {
        this._services = new Map();
        this._state = new Map();
    }

    registerService(name, instance) {
        this._services.set(name, instance);
        return instance;
    }

    getService(name) {
        return this._services.get(name) ?? null;
    }

    setState(key, value) {
        this._state.set(key, value);
    }

    getState(key, fallback = null) {
        return this._state.has(key) ? this._state.get(key) : fallback;
    }

    resetState() {
        this._state.clear();
    }
}

export const gameRegistry = new GameRegistry();
