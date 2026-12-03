export default {
    id: 'level-002',
    order: 2,
    published: true,
    name: 'Black Hole Survival',
    description:
        'A giant purple-blue singularity is growing stronger. Gather 20 Shields and escape before the core countdown hits zero.',
    difficulty: 'Medium',
    background: {
        color: '#070316',
        starCount: 180,
        nebulaColor: 0x3b0764
    },
    environment: {
        type: 'black_hole_horizon',
        hazardLevel: 2
    },
    playerSpawn: {
        x: 90,
        y: 120,
        shipTextureKey: 'ship_default'
    },
    timer: {
        enabled: true,
        duration: 75,
        displayInsideBlackHole: true
    },
    targetShields: 20,
    blackHole: {
        enabled: true,
        x: 450,
        y: 300,
        radius: 62,
        pullRadius: 540,
        strength: 90,
        increaseOverTime: true,
        growthRate: 2.2,
        colorPrimary: 0x7c3aed,
        colorSecondary: 0x2563eb,
        suctionOnFail: true
    },
    exit: {
        enabled: true,
        type: 'portal',
        x: 810,
        y: 485,
        label: 'ESCAPE PORTAL',
        requireObjectivesBeforeOpen: true
    },
    obstacles: {
        staticCount: 5,
        movingCount: 4,
        speed: 95,
        textureKey: 'asteroid_default'
    },
    collectibles: {
        shieldCount: 16,
        respawn: true,
        respawnDelayMs: 2000,
        textureKey: 'shield_default'
    },
    mechanics: {
        gravity: { enabled: true },
        shieldCollection: { enabled: true },
        countdown: { enabled: true },
        movingObstacles: { enabled: true },
        speedBoosts: { enabled: true, count: 2, boostMultiplier: 1.65, durationMs: 2400 },
        shipHealth: { enabled: true, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 20 },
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
