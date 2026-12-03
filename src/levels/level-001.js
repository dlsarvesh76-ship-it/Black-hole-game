export default {
    id: 'level-001',
    order: 1,
    published: true,
    name: 'Gravity Training',
    description:
        'Master your thrusters near a mild singularity. Collect 10 Shields and reach the Exit Portal.',
    difficulty: 'Easy',
    background: {
        color: '#030712',
        starCount: 150,
        nebulaColor: 0x0f172a
    },
    environment: {
        type: 'deep_space',
        hazardLevel: 1
    },
    playerSpawn: {
        x: 95,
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
        radius: 44,
        pullRadius: 420,
        strength: 55,
        increaseOverTime: true,
        growthRate: 0.9,
        colorPrimary: 0x6366f1,
        colorSecondary: 0x0ea5e9,
        suctionOnFail: true
    },
    exit: {
        enabled: true,
        type: 'portal',
        x: 805,
        y: 300,
        label: 'EXIT PORTAL',
        requireObjectivesBeforeOpen: true
    },
    obstacles: {
        staticCount: 5,
        movingCount: 0,
        speed: 60,
        textureKey: 'asteroid_default'
    },
    collectibles: {
        shieldCount: 14,
        respawn: true,
        respawnDelayMs: 2200,
        textureKey: 'shield_default'
    },
    mechanics: {
        gravity: { enabled: true },
        shieldCollection: { enabled: true },
        countdown: { enabled: true },
        movingObstacles: { enabled: false },
        speedBoosts: { enabled: true, count: 1, boostMultiplier: 1.5, durationMs: 2500 },
        shipHealth: { enabled: true, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 10 },
        { type: 'reach_exit', target: 'exit_portal' }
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
