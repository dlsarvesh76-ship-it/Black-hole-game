import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';

/**
 * Independent countdown and elapsed-time tracker.
 */
export class TimerSystem {
    constructor({ enabled = true, duration = 60 } = {}) {
        this.enabled = enabled;
        this.duration = duration;
        this.remaining = duration;
        this.elapsed = 0;
        this.paused = false;
        this.expired = false;
        this._lastWholeSecond = Math.ceil(duration);
    }

    update(deltaMs) {
        if (this.paused) return;
        const deltaSec = Math.max(0, deltaMs / 1000);
        this.elapsed += deltaSec;

        if (!this.enabled || this.expired) return;

        this.remaining = Math.max(0, this.remaining - deltaSec);
        const wholeSecond = Math.ceil(this.remaining);

        if (wholeSecond !== this._lastWholeSecond) {
            this._lastWholeSecond = wholeSecond;
            gameEvents.emit(GAME_EVENTS.TIMER_TICK, {
                remaining: this.remaining,
                elapsed: this.elapsed,
                duration: this.duration
            });
        }

        if (this.remaining <= 0 && !this.expired) {
            this.expired = true;
            gameEvents.emit(GAME_EVENTS.TIMER_EXPIRED, {
                elapsed: this.elapsed
            });
        }
    }

    pause() {
        this.paused = true;
    }

    resume() {
        this.paused = false;
    }

    getRemaining() {
        return this.remaining;
    }

    getElapsed() {
        return this.elapsed;
    }

    isExpired() {
        return this.enabled && this.expired;
    }
}
