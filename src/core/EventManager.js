/**
 * Canonical game event names for decoupled communication across systems and UI.
 */
export const GAME_EVENTS = {
    LEVEL_LOADED: 'level:loaded',
    LEVEL_STARTED: 'level:started',
    LEVEL_COMPLETED: 'level:completed',
    LEVEL_FAILED: 'level:failed',
    SHIELD_COLLECTED: 'shield:collected',
    OBJECTIVE_UPDATED: 'objective:updated',
    OBJECTIVES_ALL_COMPLETE: 'objective:all_complete',
    TIMER_TICK: 'timer:tick',
    TIMER_EXPIRED: 'timer:expired',
    HEALTH_CHANGED: 'player:health_changed',
    COLLISION_HIT: 'player:collision_hit',
    BOOST_ACTIVATED: 'player:boost_activated',
    GRAVITY_CHANGED: 'gravity:changed',
    PAUSE_TOGGLED: 'game:pause_toggled',
    SETTINGS_CHANGED: 'settings:changed',
    PROGRESS_UPDATED: 'progress:updated'
};

/**
 * Lightweight, leak-safe EventEmitter for game-wide pub/sub.
 */
export class EventManager {
    constructor() {
        this._listeners = new Map();
    }

    on(event, callback, context = null) {
        if (typeof callback !== 'function') return () => {};
        if (!this._listeners.has(event)) {
            this._listeners.set(event, new Set());
        }
        const entry = { callback, context };
        this._listeners.get(event).add(entry);
        return () => this.off(event, callback, context);
    }

    once(event, callback, context = null) {
        const unsubscribe = this.on(
            event,
            (...args) => {
                unsubscribe();
                callback.apply(context, args);
            },
            context
        );
        return unsubscribe;
    }

    off(event, callback, context = null) {
        const set = this._listeners.get(event);
        if (!set) return;
        for (const entry of set) {
            if (entry.callback === callback && entry.context === context) {
                set.delete(entry);
            }
        }
        if (set.size === 0) {
            this._listeners.delete(event);
        }
    }

    emit(event, payload) {
        const set = this._listeners.get(event);
        if (!set) return;
        for (const entry of Array.from(set)) {
            entry.callback.call(entry.context, payload);
        }
    }

    clear(event = null) {
        if (event) {
            this._listeners.delete(event);
        } else {
            this._listeners.clear();
        }
    }
}

export const gameEvents = new EventManager();
