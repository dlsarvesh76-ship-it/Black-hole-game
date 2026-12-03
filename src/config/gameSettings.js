/**
 * Global engine settings and constants for Black Hole Run.
 */
export const GAME_SETTINGS = {
    title: 'BLACK HOLE RUN',
    subtitle: 'ESCAPE TO EARTH',
    width: 900,
    height: 600,
    storageKey: 'black_hole_run_save_v1',
    defaultDifficulty: 'Medium',
    levelsPerPage: 6,
    player: {
        baseSpeed: 270,
        drag: 180,
        maxHealth: 100,
        hitboxRadius: 14,
        invulnerabilityMs: 900
    },
    audio: {
        masterVolume: 0.6,
        sfxEnabled: true,
        musicEnabled: true
    }
};

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard', 'Expert', 'Custom'];

export const DIFFICULTY_PRESETS = {
    Easy: {
        label: 'Easy',
        color: '#22c55e',
        shipSpeedMultiplier: 1.15,
        gravityMultiplier: 0.75,
        obstacleDensityMultiplier: 0.7,
        obstacleSpeedMultiplier: 0.75,
        countdownMultiplier: 1.25,
        shieldTargetMultiplier: 0.8,
        collisionDamageMultiplier: 0.6,
        hazardIntensityMultiplier: 0.75
    },
    Medium: {
        label: 'Medium',
        color: '#00e5ff',
        shipSpeedMultiplier: 1.0,
        gravityMultiplier: 1.0,
        obstacleDensityMultiplier: 1.0,
        obstacleSpeedMultiplier: 1.0,
        countdownMultiplier: 1.0,
        shieldTargetMultiplier: 1.0,
        collisionDamageMultiplier: 1.0,
        hazardIntensityMultiplier: 1.0
    },
    Hard: {
        label: 'Hard',
        color: '#f59e0b',
        shipSpeedMultiplier: 0.95,
        gravityMultiplier: 1.25,
        obstacleDensityMultiplier: 1.3,
        obstacleSpeedMultiplier: 1.3,
        countdownMultiplier: 0.9,
        shieldTargetMultiplier: 1.15,
        collisionDamageMultiplier: 1.35,
        hazardIntensityMultiplier: 1.25
    },
    Expert: {
        label: 'Expert',
        color: '#ef4444',
        shipSpeedMultiplier: 0.9,
        gravityMultiplier: 1.5,
        obstacleDensityMultiplier: 1.6,
        obstacleSpeedMultiplier: 1.6,
        countdownMultiplier: 0.8,
        shieldTargetMultiplier: 1.3,
        collisionDamageMultiplier: 1.75,
        hazardIntensityMultiplier: 1.5
    },
    Custom: {
        label: 'Custom',
        color: '#c084fc',
        shipSpeedMultiplier: 1.0,
        gravityMultiplier: 1.0,
        obstacleDensityMultiplier: 1.0,
        obstacleSpeedMultiplier: 1.0,
        countdownMultiplier: 1.0,
        shieldTargetMultiplier: 1.0,
        collisionDamageMultiplier: 1.0,
        hazardIntensityMultiplier: 1.0
    }
};
