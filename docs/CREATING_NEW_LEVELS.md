# Creating New Levels – Developer Guide

**Black Hole Run** uses a 100% data-driven level architecture. Adding Level 4, Level 5, or Level 100 requires **only** creating a configuration file and registering it in `src/levels/levelRegistry.js`.

You do **not** need to modify `main.js`, `GameplayScene.js`, `LevelManager.js`, or any existing level files.

---

## Step-by-Step: Adding a New Level

### Step 1: Create the Level File
Create a new file in `src/levels/`, following the naming convention `level-XXX.js` (for example, `src/levels/level-005.js`).

### Step 2: Configure the Level Using the Template
Paste and customize the reusable template below:

```js
export default {
    id: 'level-005',
    order: 5,
    published: true,
    name: 'Solar Storm Gauntlet',
    description: 'Survive solar surges while gathering 35 Shields to open the Warp Gate.',
    difficulty: 'Hard',
    background: {
        color: '#09040f',
        starCount: 200,
        nebulaColor: 0x7c2d12
    },
    environment: {
        type: 'solar_corona',
        hazardLevel: 4
    },
    playerSpawn: {
        x: 90,
        y: 300,
        shipTextureKey: 'ship_interceptor'
    },
    timer: {
        enabled: true,
        duration: 95,
        displayInsideBlackHole: false
    },
    targetShields: 35,
    blackHole: {
        enabled: true,
        x: 450,
        y: 300,
        radius: 56,
        pullRadius: 480,
        strength: 95,
        increaseOverTime: true,
        growthRate: 1.8,
        colorPrimary: 0x9333ea,
        colorSecondary: 0x2563eb,
        suctionOnFail: true
    },
    exit: {
        enabled: true,
        type: 'portal', // 'portal' or 'earth'
        x: 810,
        y: 300,
        label: 'WARP GATE',
        requireObjectivesBeforeOpen: true
    },
    obstacles: {
        staticCount: 4,
        movingCount: 8,
        speed: 130,
        textureKey: 'asteroid_default'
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
        solarStorms: { enabled: true, intervalMs: 9000, durationMs: 2500, force: 130 },
        speedBoosts: { enabled: true, count: 2, boostMultiplier: 1.7, durationMs: 2500 },
        laserBarriers: { enabled: false, count: 0, cycleMs: 3000 },
        wormholes: { enabled: false, pairs: [] },
        magneticFields: { enabled: false, zones: [] },
        spaceDebris: { enabled: false, count: 0 },
        shipHealth: { enabled: true, maxHealth: 100, collisionDamage: 34 }
    },
    objectives: [
        { type: 'collect_shields', target: 35 },
        { type: 'reach_exit', target: 'exit_portal' }
    ],
    objectiveMode: 'ALL', // 'ALL' (AND) or 'ANY' (OR)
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
```

### Step 3: Register the Level
Open `src/levels/levelRegistry.js`, import your new file, and add it to `REGISTERED_LEVELS`:

```js
import level001 from './level-001.js';
import level002 from './level-002.js';
import level003 from './level-003.js';
import level004 from './level-004.js';
import level005 from './level-005.js';

export const REGISTERED_LEVELS = [
    level001,
    level002,
    level003,
    level004,
    level005
];
```

### Step 4: Validate & Test
1. Run `npm test` to verify your configuration passes schema validation.
2. Run `npm run dev` and open `http://localhost:5173/?level=level-005` to test immediately.
3. If you want to test a draft level before releasing it to players, set `published: false` and view it via `http://localhost:5173/?dev=1`.

---

## Validation Checklist
Before your level can load, `validators.js` automatically checks:
- `id` is a unique non-empty string.
- `name` is a non-empty string.
- `difficulty` is one of `Easy`, `Medium`, `Hard`, `Expert`, `Custom`.
- `timer.duration` is a positive number when `timer.enabled` is true.
- `playerSpawn.x` is `0..900` and `playerSpawn.y` is `0..600`.
- `objectives` is a non-empty array with valid types (`collect_shields`, `reach_exit`, `reach_destination`, `survive_duration`, `avoid_collisions`, `destroy_obstacles`).
- Asset references do not use local filesystem paths (`C:\...`, `/Users/...`).
