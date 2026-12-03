import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));
import { GAME_EVENTS, gameEvents } from '../src/core/EventManager.js';
import { REGISTERED_LEVELS } from '../src/levels/levelRegistry.js';
import { DifficultyManager } from '../src/managers/DifficultyManager.js';
import { LevelManager } from '../src/managers/LevelManager.js';
import { ProgressManager } from '../src/managers/ProgressManager.js';
import { SaveManager } from '../src/managers/SaveManager.js';
import { DifficultySystem } from '../src/systems/DifficultySystem.js';
import { GravitySystem } from '../src/systems/GravitySystem.js';
import { ObjectiveSystem } from '../src/systems/ObjectiveSystem.js';
import { ScoreSystem } from '../src/systems/ScoreSystem.js';
import { TimerSystem } from '../src/systems/TimerSystem.js';
import { LevelCompletePopup } from '../src/ui/LevelComplete.js';
import { validateLevelConfig } from '../src/utils/validators.js';

function createMemoryStorage() {
    const store = new Map();
    return {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k)
    };
}

describe('LevelRegistry & LevelManager', () => {
    it('loads initial 3 published levels and keeps unpublished level-004 hidden from normal players', () => {
        const lm = new LevelManager(REGISTERED_LEVELS);
        expect(lm.getInvalidLevels()).toHaveLength(0);

        const published = lm.getAvailableLevels();
        expect(published.map((l) => l.id)).toEqual(['level-001', 'level-002', 'level-003']);

        const all = lm.getAvailableLevels({ includeUnpublished: true });
        expect(all.map((l) => l.id)).toEqual(['level-001', 'level-002', 'level-003', 'level-004']);

        const lvl4 = lm.loadLevel('level-004');
        expect(lvl4.ok).toBe(true);
        expect(lvl4.level.name).toBe('Asteroid Escape');
        expect(lvl4.level.targetShields).toBe(25);
    });

    it('rejects invalid level configurations gracefully without breaking valid levels', () => {
        const lm = new LevelManager([
            REGISTERED_LEVELS[0],
            {
                id: 'bad-level',
                name: '',
                difficulty: 'Impossible',
                timer: { enabled: true, duration: -5 },
                playerSpawn: { x: -50, y: 9999 },
                objectives: [],
                assets: { bg: 'C:\\Users\\Secret\\bg.png' }
            },
            {
                id: 'level-001', // duplicate ID
                name: 'Duplicate',
                objectives: [{ type: 'reach_exit', target: 'exit_portal' }]
            }
        ]);

        expect(lm.getAvailableLevels()).toHaveLength(1);
        expect(lm.getInvalidLevels()).toHaveLength(2);

        const badLoad = lm.loadLevel('bad-level');
        expect(badLoad.ok).toBe(false);
        expect(badLoad.error).toContain('failed validation');
    });

    it('validates absolute local path rejection in assets', () => {
        const res = validateLevelConfig({
            id: 'test-asset',
            name: 'Asset Test',
            objectives: [{ type: 'reach_exit', target: 'portal' }],
            assets: { customShip: 'D:\\projects\\ship.png' }
        });
        expect(res.valid).toBe(false);
        expect(res.errors.some((e) => e.includes('hardcoded local filesystem paths'))).toBe(true);
    });
});

describe('SaveManager & ProgressManager', () => {
    it('unlocks level-001 initially, unlocks next level on completion, and persists across reload', () => {
        const storage = createMemoryStorage();
        const lm = new LevelManager(REGISTERED_LEVELS);
        const save1 = new SaveManager('test_key', storage);
        const prog1 = new ProgressManager(save1, lm);

        expect(prog1.isLevelUnlocked('level-001')).toBe(true);
        expect(prog1.isLevelUnlocked('level-002')).toBe(false);
        expect(prog1.isLevelUnlocked('level-003')).toBe(false);

        const res1 = prog1.recordLevelCompletion('level-001', {
            score: 1450,
            shieldsCollected: 8,
            timeRemaining: 24
        });
        expect(res1.unlockedNextId).toBe('level-002');
        expect(prog1.isLevelCompleted('level-001')).toBe(true);
        expect(prog1.isLevelUnlocked('level-002')).toBe(true);
        expect(prog1.isLevelUnlocked('level-003')).toBe(false);
        expect(prog1.getContinueLevelId()).toBe('level-002');

        // Replay level-001 with higher score
        prog1.recordLevelCompletion('level-001', {
            score: 1800,
            shieldsCollected: 8,
            timeRemaining: 30
        });
        expect(prog1.getLevelStats('level-001').bestScore).toBe(1800);
        expect(prog1.getLevelStats('level-001').completions).toBe(2);

        // Complete level-002 -> unlocks level-003
        const res2 = prog1.recordLevelCompletion('level-002', {
            score: 2100,
            shieldsCollected: 20,
            timeRemaining: 18
        });
        expect(res2.unlockedNextId).toBe('level-003');
        expect(prog1.isLevelUnlocked('level-003')).toBe(true);
        expect(prog1.getContinueLevelId()).toBe('level-003');

        // Complete level-003 -> Final Victory (no next published level)
        const res3 = prog1.recordLevelCompletion('level-003', {
            score: 3200,
            shieldsCollected: 30,
            timeRemaining: 15
        });
        expect(res3.unlockedNextId).toBeNull();

        // Simulate browser refresh with a new SaveManager + ProgressManager reading same storage
        const save2 = new SaveManager('test_key', storage);
        const prog2 = new ProgressManager(save2, lm);
        expect(prog2.isLevelCompleted('level-001')).toBe(true);
        expect(prog2.isLevelCompleted('level-002')).toBe(true);
        expect(prog2.isLevelCompleted('level-003')).toBe(true);
        expect(prog2.isLevelUnlocked('level-002')).toBe(true);
        expect(prog2.isLevelUnlocked('level-003')).toBe(true);
        expect(prog2.getLevelStats('level-001').bestScore).toBe(1800);
        expect(prog2.getTotalShieldPoints()).toBe(66);

        prog2.resetProgress();
        expect(prog2.isLevelCompleted('level-001')).toBe(false);
        expect(prog2.isLevelUnlocked('level-002')).toBe(false);
        expect(prog2.isLevelUnlocked('level-003')).toBe(false);
    });
});

describe('TimerSystem, GravitySystem, ObjectiveSystem, DifficultySystem, ScoreSystem', () => {
    it('counts down accurately and triggers expiration', () => {
        const timer = new TimerSystem({ enabled: true, duration: 3 });
        expect(timer.isExpired()).toBe(false);
        timer.update(1500);
        expect(timer.getRemaining()).toBeCloseTo(1.5, 2);
        timer.update(1600);
        expect(timer.isExpired()).toBe(true);
        expect(timer.getRemaining()).toBe(0);
    });

    it('evaluates ALL (AND) and ANY (OR) objective modes', () => {
        const andObj = new ObjectiveSystem(
            [
                { type: 'collect_shields', target: 8 },
                { type: 'reach_exit', target: 'exit_portal' }
            ],
            'ALL'
        );
        let completeEvents = 0;
        const unsub = gameEvents.on(GAME_EVENTS.OBJECTIVES_ALL_COMPLETE, () => {
            completeEvents += 1;
        });

        expect(andObj.areExitPrerequisitesMet()).toBe(false);
        andObj.updateState({ shieldsCollected: 8 });
        expect(andObj.areExitPrerequisitesMet()).toBe(true);
        expect(andObj.isComplete()).toBe(false);
        andObj.updateState({ reachedExit: true });
        expect(andObj.isComplete()).toBe(true);
        // Subsequent updates must not emit duplicate completion events
        andObj.updateState({ elapsedSeconds: 10 });
        andObj.updateState({ shieldsCollected: 9 });
        expect(completeEvents).toBe(1);
        unsub();

        const orObj = new ObjectiveSystem(
            [
                { type: 'collect_shields', target: 5 },
                { type: 'survive_duration', target: 30 }
            ],
            'ANY'
        );
        expect(orObj.updateState({ shieldsCollected: 5 })).toBe(true);
    });

    it('computes increasing black hole gravity and capture radius', () => {
        const grav = new GravitySystem({
            enabled: true,
            x: 450,
            y: 300,
            strength: 100,
            pullRadius: 400,
            captureRadius: 35,
            increaseOverTime: true,
            growthRate: 10
        });

        const pull1 = grav.computePullVector(350, 300);
        expect(pull1.ax).toBeGreaterThan(0);
        expect(pull1.ay).toBe(0);

        grav.update(2000); // +20 strength
        const pull2 = grav.computePullVector(350, 300);
        expect(pull2.ax).toBeGreaterThan(pull1.ax);
        expect(grav.isCaptured(460, 310)).toBe(true);
    });

    it('scales parameters via DifficultyManager and DifficultySystem', () => {
        const lm = new LevelManager(REGISTERED_LEVELS);
        const level2 = lm.getLevelById('level-002');
        const dm = new DifficultyManager();

        const easy = new DifficultySystem(dm.resolveForLevel(level2, 'Easy')).computeEffectiveParams(level2);
        const expert = new DifficultySystem(dm.resolveForLevel(level2, 'Expert')).computeEffectiveParams(level2);

        expect(easy.shipSpeed).toBeGreaterThan(expert.shipSpeed);
        expect(expert.gravityStrength).toBeGreaterThan(easy.gravityStrength);
        expect(expert.targetShields).toBeGreaterThan(easy.targetShields);
    });

    it('calculates score with shields, time bonus, and collision penalty', () => {
        const score = new ScoreSystem();
        score.addShield(10);
        score.recordCollision();
        const total = score.calculateFinalScore(20, 1);
        expect(total).toBe(10 * 100 + 20 * 15 - 40);
    });
});

function createMockScene() {
    const createdTexts = [];
    const makeNode = (extra = {}) => {
        const listeners = new Map();
        const node = {
            ...extra,
            setDepth: () => node,
            setInteractive: () => {
                node.interactive = true;
                return node;
            },
            disableInteractive: () => {
                node.interactive = false;
                return node;
            },
            setStrokeStyle: () => node,
            setOrigin: () => node,
            setScale: () => node,
            setAlpha: () => node,
            add: () => node,
            destroy: () => {},
            on: (evt, cb) => {
                listeners.set(evt, cb);
                return node;
            },
            emitPointerDown: () => listeners.get('pointerdown')?.()
        };
        return node;
    };

    return {
        createdTexts,
        add: {
            container: () => makeNode(),
            rectangle: () => makeNode(),
            text: (_x, _y, label) => {
                const t = makeNode({ label });
                createdTexts.push(t);
                return t;
            }
        },
        tweens: {
            add: () => ({ stop: () => {} })
        }
    };
}

describe('LevelCompletePopup Button Wiring', () => {
    it('wires NEXT LEVEL, RESTART LEVEL, and MAIN MENU and prevents double clicks', () => {
        const scene = createMockScene();
        let nextClicks = 0;
        let replayClicks = 0;
        let menuClicks = 0;

        const popup = new LevelCompletePopup(scene, {
            levelNumber: 1,
            levelName: 'Gravity Training',
            shieldsCollected: 8,
            hullPercent: 80,
            score: 1200,
            completionTime: 25,
            nextLevel: { id: 'level-002', name: 'Black Hole Survival' },
             onNextLevel: () => {
                nextClicks += 1;
            },
            onReplay: () => {
                replayClicks += 1;
            },
            onMainMenu: () => {
                menuClicks += 1;
            }
        });

        const nextBtn = scene.createdTexts.find((t) => t.label === 'NEXT LEVEL');
        const restartBtn = scene.createdTexts.find((t) => t.label === 'RESTART LEVEL');
        const menuBtn = scene.createdTexts.find((t) => t.label === 'MAIN MENU');

        expect(nextBtn?.interactive).toBe(true);
        expect(restartBtn?.interactive).toBe(true);
        expect(menuBtn?.interactive).toBe(true);

        // Clicking NEXT LEVEL fires once and locks all buttons
        nextBtn.emitPointerDown();
        nextBtn.emitPointerDown();
        restartBtn.emitPointerDown();
        expect(nextClicks).toBe(1);
        expect(replayClicks).toBe(0);
        expect(menuClicks).toBe(0);

        popup.destroy();
    });

    it('hides NEXT LEVEL on Final Mission and wires PLAY AGAIN + MAIN MENU', () => {
        const scene = createMockScene();
        let replayClicks = 0;
        let menuClicks = 0;

        new LevelCompletePopup(scene, {
            levelNumber: 3,
            levelName: 'Final Mission: Reach Earth',
            shieldsCollected: 30,
            hullPercent: 100,
            score: 3500,
            completionTime: 58,
            nextLevel: null,
            onReplay: () => {
                replayClicks += 1;
            },
            onMainMenu: () => {
                menuClicks += 1;
            }
        });

        expect(scene.createdTexts.find((t) => t.label === 'NEXT LEVEL')).toBeUndefined();
        const playAgainBtn = scene.createdTexts.find((t) => t.label === 'PLAY AGAIN');
        const menuBtn = scene.createdTexts.find((t) => t.label === 'MAIN MENU');

        expect(playAgainBtn?.interactive).toBe(true);
        expect(menuBtn?.interactive).toBe(true);

        menuBtn.emitPointerDown();
        expect(menuClicks).toBe(1);
        expect(replayClicks).toBe(0);
    });
});
