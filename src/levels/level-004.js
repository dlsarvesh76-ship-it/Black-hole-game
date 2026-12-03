/**
 * Temporary demonstration level proving data-driven extensibility without engine changes.
 * Set `published: true` when ready to release to normal players.
 */
export default {
    id: 'level-004',
    order: 4,
    published: false,
    name: 'Asteroid Escape',
    description:
        'Dodge dense moving asteroids and space debris, gather 25 Shields, and reach the exit portal.',
    difficulty: 'Hard',
    background: {
        color: '#09090b',
        starCount: 200,
        nebulaColor: 0x451a03
    },
    environment: {
        type: 'asteroid_field',
        hazardLevel: 3
    },
    playerSpawn: {
        x: 90,
        y: 300,
        shipTextureKey: 'ship_interceptor'
    },
    timer: {
        enabled: true,
        duration: 90,
        displayInsideBlackHole: false
    },
    targetShields: 25,
    blackHole: {
        enabled: false
    },
    exit: {
        enabled: true,
        type: 'portal',
        x: 810,
        y: 300,
        label: 'WARP GATE',
        requireObjectivesBeforeOpen: true
    },
    obstacles: {
        staticCount: 4,
        movingCount: 10,
        speed: 135,
        textureKey: 'asteroid_default'
    },
    collectibles: {
        shieldCount: 18,
        respawn: true,
        respawnDelayMs: 1800,
        textureKey: 'shield_default'
    },
    mechanics: {
        gravity: { enabled: false },
        shieldCollection: { enabled: true },
        countdown: { enabled: true },
        movingObstacles: { enabled: true },
        spaceDebris: { enabled: true, count: 4 },
        speedBoosts: { enabled: true, count: 2, boostMultiplier: 1.75, durationMs: 2500 },
        shipHealth: { enabled: true, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 25 },
        { type: 'reach_exit', target: 'exit_portal' }
    ],
    objectiveMode: 'ALL',
    losingConditions: {
        timeout: true,
        blackHoleCapture: false,
        zeroHealth: true,
        collisionInstantFail: false
    },
    visualEffects: {
        thrusterParticles: true,
        screenShakeOnHit: true,
        suctionAnimation: false
    }
};
