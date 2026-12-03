/**
 * Utility helper functions for Black Hole Run.
 */

export function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Deep-merges source objects into a new target object without mutating inputs.
 */
export function deepMerge(target, ...sources) {
    const output = isPlainObject(target) ? { ...target } : {};
    for (const source of sources) {
        if (!isPlainObject(source)) continue;
        for (const [key, value] of Object.entries(source)) {
            if (isPlainObject(value) && isPlainObject(output[key])) {
                output[key] = deepMerge(output[key], value);
            } else if (Array.isArray(value)) {
                output[key] = value.map((item) => (isPlainObject(item) ? deepMerge({}, item) : item));
            } else {
                output[key] = value;
            }
        }
    }
    return output;
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function distanceBetween(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.hypot(dx, dy);
}

export function formatTime(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Picks a random coordinate within bounds that stays clear of exclusion circles.
 */
export function findSafeSpawnPoint({
    width,
    height,
    padding = 48,
    exclusions = [],
    maxAttempts = 40,
    rng = Math.random
}) {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const x = padding + rng() * Math.max(1, width - padding * 2);
        const y = padding + rng() * Math.max(1, height - padding * 2);
        const blocked = exclusions.some(
            (zone) => distanceBetween(x, y, zone.x, zone.y) < (zone.radius || 60)
        );
        if (!blocked) {
            return { x, y };
        }
    }
    return {
        x: clamp(padding + rng() * (width - padding * 2), padding, width - padding),
        y: clamp(padding + rng() * (height - padding * 2), padding, height - padding)
    };
}
