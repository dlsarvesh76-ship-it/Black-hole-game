# BLACK HOLE RUN – ESCAPE TO EARTH

A scalable, data-driven 2D space survival game built with **Phaser 3**, **ES6+ JavaScript**, and **Vite**, designed for effortless expansion from 3 launch missions to 50, 100, or more levels without modifying core gameplay code.

---

## 1. Project Overview

Pilot your spacecraft away from collapsing singularities, dodge asteroid fields and deep-space hazards, collect energy Shields, and reach the Escape Portal (or Earth) before time expires.

### Launch Missions
1. **Level 1 – Gravity Training**: Beginner-friendly space environment, basic controls, gradually increasing gravity, static obstacles, 10 Shields, Exit Portal.
2. **Level 2 – Black Hole Survival**: Giant glowing purple-and-blue black hole with an integrated countdown timer inside the core, increasing gravity over time, moving obstacles, 20 Shields, and failure suction animation.
3. **Level 3 – Final Mission: Reach Earth**: Deep-space flight to Earth with moving ice asteroids, solar storm surges, 30 Shields, and a 90-second countdown.

*(A temporary `level-004` configuration with `published: false` is included to demonstrate zero-code level expansion without exposing it to normal players.)*

---

## 2. Technology Stack

- **HTML5 & CSS3**
- **JavaScript (ES6+ Modules)**
- **Phaser 3** (Arcade Physics, Scale Manager, Scene System, Procedural Graphics)
- **Vite** (Development server & static production bundler)
- **Node.js & npm**
- **LocalStorage** (Client-side progression & settings persistence)
- **Vitest** (Unit & configuration validation testing)
- **Vercel / GitHub** (Frontend-only static deployment)

---

## 3. Project Folder Explanation

```text
black-hole-run/
├── index.html
├── package.json
├── vercel.json
├── README.md
├── docs/
│   └── CREATING_NEW_LEVELS.md
├── tests/
│   └── engine.test.js
└── src/
    ├── main.js                     # Application bootstrap & service wiring
    ├── style.css                   # Responsive viewport styling
    ├── config/
    │   ├── gameSettings.js         # Global dimensions, presets, storage keys
    │   └── levelSchema.js          # Canonical level defaults & allowed values
    ├── core/
    │   ├── EventManager.js         # Pub/sub event bus (GAME_EVENTS)
    │   ├── GameConfig.js           # Phaser 3 configuration (Scale.FIT)
    │   └── GameRegistry.js         # Central service locator
    ├── levels/
    │   ├── levelRegistry.js        # Registered level list
    │   ├── level-001.js            # Level 1: Gravity Training
    │   ├── level-002.js            # Level 2: Black Hole Survival
    │   ├── level-003.js            # Level 3: Final Mission: Reach Earth
    │   └── level-004.js            # Unpublished demo level (Asteroid Escape)
    ├── managers/
    │   ├── AssetManager.js         # Procedural textures, external loader, WebAudio SFX
    │   ├── DifficultyManager.js    # Resolves Easy/Medium/Hard/Expert/Custom profiles
    │   ├── LevelManager.js         # Validates, indexes, and loads levels by stable ID
    │   ├── ProgressManager.js      # Unlocks levels, tracks best scores & total shields
    │   └── SaveManager.js          # LocalStorage persistence
    ├── objects/
    │   ├── BlackHole.js            # Singularity visuals, inner timer, suction animation
    │   ├── ExitPortal.js           # Portal / Earth destination with lock state
    │   ├── Obstacle.js             # Pooled static & moving obstacles
    │   ├── Shield.js               # Pooled Shield collectibles with safe respawn
    │   └── Spaceship.js            # Player ship, thrusters, health & i-frames
    ├── scenes/
    │   ├── BootScene.js            # Generates core textures & routes to Menu/Level
    │   ├── MenuScene.js            # Hosts MainMenu & paginated LevelSelection
    │   ├── GameplayScene.js        # Reusable data-driven level engine
    │   ├── VictoryScene.js         # Mission complete & next-level transition
    │   └── GameOverScene.js        # Failure reason & retry options
    ├── systems/
    │   ├── CollisionSystem.js      # Physics overlap/collider management
    │   ├── DifficultySystem.js     # Applies difficulty multipliers to level params
    │   ├── GravitySystem.js        # Radial gravitational pull & capture logic
    │   ├── MechanicRegistry.js     # Pluggable gameplay mechanics registry
    │   ├── ObjectiveSystem.js      # AND/OR composite objective evaluator
    │   ├── ScoreSystem.js          # Score & bonus calculation
    │   └── TimerSystem.js          # Countdown & survival timer
    ├── ui/
    │   ├── HUD.js                  # In-game timer, objectives, health, pause
    │   ├── LevelComplete.js        # Shared Victory/GameOver panel renderer
    │   ├── LevelSelection.js       # Paginated level grid (scales to 100+ levels)
    │   ├── MainMenu.js             # Continue, Select Level, Difficulty, Sound, Reset
    │   └── PauseMenu.js            # Resume, Restart, Level Select, Main Menu
    └── utils/
        ├── helpers.js              # Deep merge, safe spawn math, time formatting
        └── validators.js           # Schema validation & normalization
```

---

## 4. Architecture Explanation

- **Data-Driven Levels**: `GameplayScene` contains zero level-specific logic. It reads any validated config from `LevelManager`, resolves difficulty via `DifficultyManager` + `DifficultySystem`, builds the environment, spawns objects, and activates only the mechanics enabled in `config.mechanics`.
- **Stable IDs**: Progression and transitions use stable string IDs (`level-001`, `level-002`, ...) rather than hardcoded array indices.
- **Pluggable Mechanics**: `MechanicRegistry` manages optional mechanics (`speedBoosts`, `solarStorms`, `laserBarriers`, `wormholes`, `magneticFields`, `spaceDebris`).
- **Validation & Fault Isolation**: `validators.js` checks every level on startup. Invalid levels are logged and isolated in `LevelManager.getInvalidLevels()` without crashing valid levels.

---

## 5. Level Configuration Explanation

Each level file in `src/levels/` exports a plain JS object merged with `LEVEL_DEFAULTS` (`src/config/levelSchema.js`):

- `id`, `order`, `published`: Unique ID, sort order, and visibility flag.
- `name`, `description`, `difficulty`: Metadata and preset (`Easy`, `Medium`, `Hard`, `Expert`, `Custom`).
- `background` & `environment`: Star count, background hex, nebula tint, environment type.
- `playerSpawn`: `{ x, y, shipTextureKey }`.
- `timer`: `{ enabled, duration, displayInsideBlackHole }`.
- `blackHole`: `{ enabled, x, y, radius, pullRadius, strength, increaseOverTime, growthRate, colorPrimary, colorSecondary, suctionOnFail }`.
- `exit`: `{ enabled, type: 'portal' | 'earth', x, y, label, requireObjectivesBeforeOpen }`.
- `obstacles` & `collectibles`: Counts, speeds, respawn behavior, texture keys.
- `mechanics`: Independent `{ enabled, ...settings }` blocks.
- `objectives` & `objectiveMode`: `'ALL'` (AND) or `'ANY'` (OR) over `collect_shields`, `reach_exit`, `reach_destination`, `survive_duration`, `avoid_collisions`, `destroy_obstacles`.

---

## 6. How to Create a New Level

See the full step-by-step guide in [docs/CREATING_NEW_LEVELS.md](docs/CREATING_NEW_LEVELS.md).

Summary:
1. Copy the template into `src/levels/level-005.js`.
2. Give it a unique `id` (e.g., `'level-005'`) and `order`.
3. Import and append it to `REGISTERED_LEVELS` in `src/levels/levelRegistry.js`.
4. No changes to `main.js`, `GameplayScene.js`, or `LevelManager.js` are required.

---

## 7. How to Add a New Gameplay Mechanic

1. Open `src/systems/MechanicRegistry.js`.
2. Register your mechanic with `mechanicRegistry.register('myMechanic', (settings, levelConfig, context) => ({ init(scene) {}, update(time, delta) {}, destroy() {} }))`.
3. Enable it in any level config under `mechanics: { myMechanic: { enabled: true, ... } }`.

---

## 8. How to Add New Assets

- **Procedural Textures**: Add a generator method in `src/managers/AssetManager.js` inside `generateCoreTextures(scene)`.
- **External Assets**: Place files under `public/assets/...` and declare them in the level's `assets` map using relative URLs (e.g., `assets: { customBg: { url: '/assets/nebula.png', type: 'image' } }`). Hardcoded local filesystem paths (`C:\...`, `/Users/...`) are rejected by validation.

---

## 9. How to Change Difficulty

- **Per-Level**: Set `difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Custom'` and optional `difficultyOverrides` inside the level file.
- **Global Player Override**: Click **DIFFICULTY** on the Main Menu to cycle between `LEVEL DEFAULT`, `Easy`, `Medium`, `Hard`, and `Expert`.

---

## 10. How to Test the Game

```bash
npm install
npm test        # Runs Vitest suite (validation, persistence, systems, level-004)
npm run dev     # Starts local Vite dev server
npm run build   # Builds static production bundle into dist/
```

To preview unpublished levels (such as `level-004`) in the browser, append `?dev=1` to the URL, or jump directly to a level with `?level=level-004`.

---

## 11. How to Deploy to Vercel

1. Push the `black-hole-run` directory to a GitHub repository.
2. Import the repository in Vercel.
3. Vercel automatically detects `vercel.json` / Vite (`npm run build` -> `dist`).
4. Click **Deploy** — no environment variables or backend services are required.
