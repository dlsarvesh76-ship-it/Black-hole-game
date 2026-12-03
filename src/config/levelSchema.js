/**
 * Canonical schema and defaults for data-driven level configurations.
 */
export const VALID_OBJECTIVE_TYPES = [
    'collect_shields',
    'reach_exit',
    'survive_duration',
    'avoid_collisions',
    'destroy_obstacles',
    'reach_destination'
];

export const VALID_EXIT_TYPES = ['portal', 'earth', 'wormhole', 'none'];

export const VALID_ENVIRONMENTS = [
    'deep_space',
    'nebula',
    'black_hole_horizon',
    'asteroid_field',
    'solar_corona',
    'earth_orbit'
];

export const LEVEL_DEFAULTS = {
    published: true,
    order: 999,
    difficulty: 'Medium',
    difficultyOverrides: {},
    background: {
        color: '#030712',
        starCount: 160,
        nebulaColor: null,
        textureKey: null
    },
    environment: {
        type: 'deep_space',
        ambientTint: 0xffffff,
        hazardLevel: 1
    },
    playerSpawn: {
        x: 100,
        y: 300,
        shipTextureKey: 'ship_default'
    },
    timer: {
        enabled: true,
        duration: 60,
        displayInsideBlackHole: false
    },
    targetShields: 10,
    blackHole: {
        enabled: true,
        x: 450,
        y: 300,
        radius: 52,
        pullRadius: 480,
        strength: 80,
        increaseOverTime: false,
        growthRate: 1.5,
        colorPrimary: 0x7c3aed,
        colorSecondary: 0x2563eb,
        suctionOnFail: true
    },
    exit: {
        enabled: true,
        type: 'portal',
        x: 800,
        y: 300,
        radius: 36,
        label: 'EXIT PORTAL',
        requireObjectivesBeforeOpen: true,
        textureKey: null
    },
    obstacles: {
        staticCount: 4,
        movingCount: 0,
        speed: 90,
        minScale: 0.7,
        maxScale: 1.3,
        destructible: false,
        textureKey: 'asteroid_default'
    },
    collectibles: {
        shieldCount: 15,
        respawn: true,
        respawnDelayMs: 2500,
        shieldValue: 1,
        textureKey: 'shield_default'
    },
    mechanics: {
        gravity: { enabled: true },
        shieldCollection: { enabled: true },
        countdown: { enabled: true },
        movingObstacles: { enabled: false },
        asteroidField: { enabled: false },
        laserBarriers: { enabled: false, count: 0, cycleMs: 3000 },
        solarStorms: { enabled: false, intervalMs: 8000, durationMs: 2500, force: 140 },
        wormholes: { enabled: false, pairs: [] },
        speedBoosts: { enabled: false, count: 0, boostMultiplier: 1.65, durationMs: 2500 },
        magneticFields: { enabled: false, zones: [] },
        spaceDebris: { enabled: false, count: 0 },
        shipHealth: { enabled: false, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 10 },
        { type: 'reach_exit', target: 'exit_portal' }
    ],
    objectiveMode: 'ALL', // 'ALL' (AND) or 'ANY' (OR)
    losingConditions: {
        timeout: true,
        blackHoleCapture: true,
        zeroHealth: false,
        collisionInstantFail: true
    },
    visualEffects: {
        thrusterParticles: true,
        screenShakeOnHit: true,
        warpLines: false,
        suctionAnimation: true
    },
    audio: {
        musicKey: 'ambient_space',
        sfxVolume: 0.7,
        customAssets: {}
    },
    assets: {}
};
