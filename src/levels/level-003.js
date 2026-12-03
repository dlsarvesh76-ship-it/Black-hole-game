export default {
    id: 'level-003',
    order: 3,
    published: true,
    name: 'Final Mission: Reach Earth',
    description:
        'Navigate deep space through moving asteroids. Collect 30 Shields and reach Earth before time runs out!',
    difficulty: 'Hard',
    background: {
        color: '#020617',
        starCount: 220,
        nebulaColor: 0x0c4a6e
    },
    environment: {
        type: 'earth_orbit',
        hazardLevel: 3
    },
    playerSpawn: {
        x: 85,
        y: 500,
        shipTextureKey: 'ship_interceptor'
    },
    timer: {
        enabled: true,
        duration: 90,
        displayInsideBlackHole: false
    },
    targetShields: 30,
    blackHole: {
        enabled: true,
        x: 380,
        y: 280,
        radius: 54,
        pullRadius: 470,
        strength: 85,
        increaseOverTime: true,
        growthRate: 1.6,
        colorPrimary: 0x9333ea,
        colorSecondary: 0x1d4ed8,
        suctionOnFail: true
    },
    exit: {
        enabled: true,
        type: 'earth',
        x: 805,
        y: 120,
        label: 'EARTH',
        requireObjectivesBeforeOpen: true
    },
    obstacles: {
        staticCount: 3,
        movingCount: 8,
        speed: 125,
        textureKey: 'asteroid_ice'
    },
    collectibles: {
        shieldCount: 18,
        respawn: true,
        respawnDelayMs: 1800,
        textureKey: 'shield_default'
    },
    mechanics: {
        gravity: { enabled: true },
        shieldCollection: { enabled: true },
        countdown: { enabled: true },
        movingObstacles: { enabled: true },
        speedBoosts: { enabled: true, count: 2, boostMultiplier: 1.7, durationMs: 2500 },
        solarStorms: { enabled: true, intervalMs: 11000, durationMs: 2200, force: 110 },
        shipHealth: { enabled: true, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 30 },
        { type: 'reach_destination', target: 'Earth' }
    ],
    objectiveMode: 'ALL',
    losingConditions: {
        timeout: true,
        blackHoleCapture: true,
        zeroHealth: true,
        collisionInstantFail: false
    },
    visualEffects: {
        thrusterParticles: true,
        screenShakeOnHit: true,
        suctionAnimation: true
    }
};
