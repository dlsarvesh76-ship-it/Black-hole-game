import Phaser from 'phaser';
import { DIFFICULTY_PRESETS, GAME_SETTINGS } from '../config/gameSettings.js';
import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';
import { gameRegistry } from '../core/GameRegistry.js';
import { BlackHole } from '../objects/BlackHole.js';
import { ExitPortal } from '../objects/ExitPortal.js';
import { ObstacleManager } from '../objects/Obstacle.js';
import { ShieldManager } from '../objects/Shield.js';
import { Spaceship } from '../objects/Spaceship.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { DifficultySystem } from '../systems/DifficultySystem.js';
import { GravitySystem } from '../systems/GravitySystem.js';
import { mechanicRegistry } from '../systems/MechanicRegistry.js';
import { ObjectiveSystem } from '../systems/ObjectiveSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { TimerSystem } from '../systems/TimerSystem.js';
import { HUD } from '../ui/HUD.js';
import { LevelCompletePopup } from '../ui/LevelComplete.js';
import { PauseMenu } from '../ui/PauseMenu.js';

/**
 * Reusable data-driven GameplayScene.
 * Executes any valid level configuration without level-specific code.
 */
export class GameplayScene extends Phaser.Scene {
    constructor() {
        super('GameplayScene');
        this._resetRefs();
    }

    _resetRefs() {
        this.levelConfig = null;
        this.effectiveParams = null;
        this.spaceship = null;
        this.blackHole = null;
        this.exitPortal = null;
        this.obstacleManager = null;
        this.shieldManager = null;
        this.gravitySystem = null;
        this.timerSystem = null;
        this.scoreSystem = null;
        this.objectiveSystem = null;
        this.collisionSystem = null;
        this.activeMechanics = [];
        this.hud = null;
        this.pauseMenu = null;
        this.levelCompletePopup = null;
        this.isPaused = false;
        this.isEnded = false;
        this._transitionScheduled = false;
        this._unsubscribers = [];
    }

    init(data = {}) {
        this._resetRefs();
        this.requestedLevelId = data.levelId || 'level-001';
    }

    async create() {
        this.events.once('shutdown', this.cleanup, this);

        const levelManager = gameRegistry.getService('levelManager');
        const difficultyManager = gameRegistry.getService('difficultyManager');
        const progressManager = gameRegistry.getService('progressManager');
        const assetManager = gameRegistry.getService('assetManager');

        const loadResult = levelManager.loadLevel(this.requestedLevelId);
        if (!loadResult.ok) {
            this._renderInvalidLevelError(loadResult.error);
            return;
        }

        this.levelConfig = loadResult.level;
        this.assetManager = assetManager;
        this.progressManager = progressManager;

        // Load optional level-specific external assets before spawning entities
        await assetManager.loadLevelAssets(this, this.levelConfig);
        if (!this.scene.isActive('GameplayScene')) return;

        progressManager.markLevelPlayed(this.levelConfig.id);

        const diffProfile = difficultyManager.resolveForLevel(this.levelConfig);
        const diffSystem = new DifficultySystem(diffProfile);
        this.effectiveParams = diffSystem.computeEffectiveParams(this.levelConfig);

        // 1. Environment & Background
        this._buildEnvironment();

        // 2. Systems initialization
        this.scoreSystem = new ScoreSystem();
        this.collisionSystem = new CollisionSystem(this);

        const countdownEnabled =
            this.levelConfig.timer?.enabled !== false &&
            this.levelConfig.mechanics?.countdown?.enabled !== false;

        this.timerSystem = new TimerSystem({
            enabled: countdownEnabled,
            duration: this.effectiveParams.timerDuration
        });

        this.objectiveSystem = new ObjectiveSystem(
            this.levelConfig.objectives,
            this.levelConfig.objectiveMode,
            { targetShields: this.effectiveParams.targetShields }
        );

        const bhConfig = this.levelConfig.blackHole || {};
        const gravityEnabled =
            bhConfig.enabled !== false && this.levelConfig.mechanics?.gravity?.enabled !== false;

        this.gravitySystem = new GravitySystem({
            enabled: gravityEnabled,
            x: bhConfig.x ?? 450,
            y: bhConfig.y ?? 300,
            strength: this.effectiveParams.gravityStrength,
            pullRadius: bhConfig.pullRadius ?? 480,
            captureRadius: (bhConfig.radius ?? 52) * 0.72,
            increaseOverTime: Boolean(bhConfig.increaseOverTime),
            growthRate: (bhConfig.growthRate ?? 1.5) * (diffProfile.gravityMultiplier ?? 1)
        });

        // 3. Spawn Black Hole
        if (bhConfig.enabled !== false) {
            this.blackHole = new BlackHole(this, {
                ...bhConfig,
                displayCountdownInside: Boolean(this.levelConfig.timer?.displayInsideBlackHole)
            });
            this.blackHole.updateCountdown(this.timerSystem.getRemaining());
        }

        // 4. Spawn Exit Portal / Earth
        if (this.levelConfig.exit?.enabled !== false) {
            const exitTex = assetManager.resolveTextureKey(
                this,
                this.levelConfig.exit.textureKey,
                this.levelConfig.exit.type === 'earth' ? 'earth_destination' : 'portal_default'
            );
            this.exitPortal = new ExitPortal(this, {
                ...this.levelConfig.exit,
                textureKey: exitTex
            });
            this.exitPortal.setOpen(this.objectiveSystem.areExitPrerequisitesMet());
        }

        // 5. Spawn Spaceship
        const shipTex = assetManager.resolveTextureKey(
            this,
            this.levelConfig.playerSpawn.shipTextureKey,
            'ship_default'
        );
        this.spaceship = new Spaceship(this, {
            x: this.levelConfig.playerSpawn.x,
            y: this.levelConfig.playerSpawn.y,
            textureKey: shipTex,
            baseSpeed: this.effectiveParams.shipSpeed,
            maxHealth: this.levelConfig.mechanics?.shipHealth?.maxHealth ?? GAME_SETTINGS.player.maxHealth
        });

        // Safe spawn exclusion zones for obstacles & shields
        const exclusions = [
            { x: this.levelConfig.playerSpawn.x, y: this.levelConfig.playerSpawn.y, radius: 105 }
        ];
        if (bhConfig.enabled !== false) {
            exclusions.push({ x: bhConfig.x ?? 450, y: bhConfig.y ?? 300, radius: (bhConfig.radius ?? 52) + 55 });
        }
        if (this.levelConfig.exit?.enabled !== false) {
            exclusions.push({ x: this.levelConfig.exit.x ?? 800, y: this.levelConfig.exit.y ?? 300, radius: 85 });
        }

        // 6. Spawn Obstacles & Shields
        const obstacleTex = assetManager.resolveTextureKey(
            this,
            this.levelConfig.obstacles?.textureKey,
            'asteroid_default'
        );
        this.obstacleManager = new ObstacleManager(
            this,
            { ...this.levelConfig.obstacles, textureKey: obstacleTex },
            this.effectiveParams,
            exclusions
        );

        if (this.levelConfig.mechanics?.shieldCollection?.enabled !== false) {
            const shieldTex = assetManager.resolveTextureKey(
                this,
                this.levelConfig.collectibles?.textureKey,
                'shield_default'
            );
            this.shieldManager = new ShieldManager(
                this,
                { ...this.levelConfig.collectibles, textureKey: shieldTex },
                exclusions
            );
        }

        // 7. Wire Core Collisions
        this._wireCoreCollisions();

        // 8. Initialize Pluggable Mechanics
        this.activeMechanics = mechanicRegistry.createEnabledMechanics(this, this.levelConfig, {
            spaceship: this.spaceship,
            collisionSystem: this.collisionSystem,
            assetManager: this.assetManager,
            effectiveParams: this.effectiveParams,
            handleHazardCollision: (source) => this._handleHazardCollision(source),
            get isEnded() {
                return false;
            }
        });

        // 9. HUD & Pause Menu
        const levelNumber = levelManager.getLevelNumber(this.levelConfig.id, { includeUnpublished: true });
        this.hud = new HUD(this, {
            levelConfig: this.levelConfig,
            levelNumber,
            effectiveParams: this.effectiveParams,
            objectiveSystem: this.objectiveSystem,
            onPause: () => this.togglePause()
        });

        this.pauseMenu = new PauseMenu(this, {
            onResume: () => this.togglePause(false),
            onRestart: () => {
                this.scene.restart({ levelId: this.levelConfig.id });
            },
            onLevelSelect: () => {
                this.scene.start('MenuScene', { view: 'levels' });
            },
            onMainMenu: () => {
                this.scene.start('MenuScene', { view: 'main' });
            }
        });

        this.input.keyboard.on('keydown-ESC', () => this.togglePause());

        // Subscribe to timer expiration and objective completion
        this._unsubscribers.push(
            gameEvents.on(GAME_EVENTS.TIMER_EXPIRED, () => {
                if (this.levelConfig.losingConditions?.timeout !== false) {
                    this._triggerDefeat('Time Expired!');
                }
            }),
            gameEvents.on(GAME_EVENTS.TIMER_TICK, ({ remaining }) => {
                this.blackHole?.updateCountdown(remaining);
            }),
            gameEvents.on(GAME_EVENTS.OBJECTIVES_ALL_COMPLETE, () => {
                this._triggerVictory();
            })
        );

        gameEvents.emit(GAME_EVENTS.LEVEL_STARTED, {
            levelId: this.levelConfig.id,
            difficulty: this.effectiveParams.difficultyName
        });
    }

    _buildEnvironment() {
        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;
        const bg = this.levelConfig.background || {};

        this.cameras.main.setBackgroundColor(bg.color || '#030712');

        if (bg.nebulaColor) {
            this.add.circle(w * 0.25, h * 0.3, 240, bg.nebulaColor, 0.16).setDepth(0);
            this.add.circle(w * 0.75, h * 0.7, 260, bg.nebulaColor, 0.14).setDepth(0);
        }

        const starCount = bg.starCount ?? 150;
        for (let i = 0; i < starCount; i++) {
            this.add
                .circle(
                    Phaser.Math.Between(0, w),
                    Phaser.Math.Between(0, h),
                    Phaser.Math.Between(1, 2),
                    0xffffff,
                    Phaser.Math.FloatBetween(0.25, 0.95)
                )
                .setDepth(1);
        }
    }

    _wireCoreCollisions() {
        // Shield collection
        if (this.shieldManager) {
            this.collisionSystem.registerOverlap(
                this.spaceship.sprite,
                this.shieldManager.group,
                (_ship, shieldSprite) => {
                    if (this.isEnded || !this.shieldManager.collect(shieldSprite)) return;
                    const value = this.levelConfig.collectibles?.shieldValue ?? 1;
                    this.scoreSystem.addShield(value);
                    this.assetManager.playSfx('shield');

                    gameEvents.emit(GAME_EVENTS.SHIELD_COLLECTED, {
                        total: this.scoreSystem.shieldsCollected
                    });

                    const allComplete = this.objectiveSystem.updateState({
                        shieldsCollected: this.scoreSystem.shieldsCollected
                    });

                    if (this.exitPortal) {
                        this.exitPortal.setOpen(this.objectiveSystem.areExitPrerequisitesMet());
                    }
                    if (allComplete) {
                        this._triggerVictory();
                    }
                }
            );
        }

        // Obstacle collision
        if (this.obstacleManager) {
            this.collisionSystem.registerOverlap(
                this.spaceship.sprite,
                this.obstacleManager.group,
                () => {
                    this._handleHazardCollision('Asteroid Collision');
                }
            );
        }

        // Exit Portal / Earth arrival
        if (this.exitPortal) {
            this.collisionSystem.registerOverlap(
                this.spaceship.sprite,
                this.exitPortal.sprite,
                () => {
                    if (this.isEnded || !this.exitPortal.isOpen) return;
                    const allComplete = this.objectiveSystem.updateState({ reachedExit: true });
                    if (allComplete) {
                        this._triggerVictory();
                    }
                }
            );
        }
    }

    _handleHazardCollision(sourceName) {
        if (this.isEnded || !this.spaceship) return;
        const now = this.time.now;
        if (this.spaceship.isInvulnerable(now)) return;

        this.scoreSystem.recordCollision();
        this.assetManager.playSfx('hit');

        if (this.levelConfig.visualEffects?.screenShakeOnHit !== false) {
            this.cameras.main.shake(180, 0.008);
        }

        this.objectiveSystem.updateState({
            collisions: this.scoreSystem.collisions
        });

        if (this.levelConfig.losingConditions?.collisionInstantFail) {
            this._triggerDefeat(`Destroyed by ${sourceName}`);
            return;
        }

        if (this.levelConfig.mechanics?.shipHealth?.enabled) {
            const dmg = this.effectiveParams.collisionDamage ?? 34;
            const res = this.spaceship.takeDamage(dmg, now);
            if (res.hit && res.health <= 0 && this.levelConfig.losingConditions?.zeroHealth !== false) {
                this._triggerDefeat(`Hull Destroyed (${sourceName})`);
            }
        }
    }

    update(time, delta) {
        if (this.isEnded || this.isPaused || !this.spaceship) return;

        // Update countdown & survival objectives
        this.timerSystem.update(delta);
        const survivalComplete = this.objectiveSystem.updateState({
            elapsedSeconds: this.timerSystem.getElapsed()
        });
        if (this.exitPortal) {
            this.exitPortal.setOpen(this.objectiveSystem.areExitPrerequisitesMet());
        }
        if (survivalComplete) {
            this._triggerVictory();
            return;
        }

        // Update gravity & check black hole capture
        this.gravitySystem.update(delta);
        const shipSprite = this.spaceship.sprite;
        const pull = this.gravitySystem.computePullVector(shipSprite.x, shipSprite.y);
        this.spaceship.update(pull);

        if (
            this.levelConfig.losingConditions?.blackHoleCapture !== false &&
            this.gravitySystem.isCaptured(shipSprite.x, shipSprite.y)
        ) {
            this._triggerDefeat('Pulled into the Black Hole!');
            return;
        }

        // Update pluggable mechanics
        for (const mech of this.activeMechanics) {
            mech.update?.(time, delta);
        }
    }

    togglePause(forceState = null) {
        if (this.isEnded || !this.pauseMenu) return;
        const nextPaused = forceState !== null ? forceState : !this.isPaused;
        if (nextPaused === this.isPaused) return;

        this.isPaused = nextPaused;
        if (this.isPaused) {
            this.physics.pause();
            this.timerSystem.pause();
            this.pauseMenu.show();
        } else {
            this.physics.resume();
            this.timerSystem.resume();
            this.pauseMenu.hide();
        }
        gameEvents.emit(GAME_EVENTS.PAUSE_TOGGLED, { paused: this.isPaused });
    }

    _triggerVictory() {
        if (this.isEnded || this._transitionScheduled) return;
        this.isEnded = true;
        this._transitionScheduled = true;
        this.spaceship?.freeze();
        this.physics?.pause();
        this.timerSystem?.pause();
        this.assetManager?.playSfx('victory');

        const diffMult =
            DIFFICULTY_PRESETS[this.effectiveParams.difficultyName]?.gravityMultiplier ?? 1;
        const timeRemaining = this.timerSystem.getRemaining();
        const completionTime = this.timerSystem.getElapsed();
        const finalScore = this.scoreSystem.calculateFinalScore(timeRemaining, diffMult);
        const hullPercent = this.spaceship
            ? Math.max(0, Math.round((this.spaceship.health / this.spaceship.maxHealth) * 100))
            : 100;

        const completion = this.progressManager.recordLevelCompletion(this.levelConfig.id, {
            score: finalScore,
            shieldsCollected: this.scoreSystem.shieldsCollected,
            timeRemaining
        });

        gameEvents.emit(GAME_EVENTS.LEVEL_COMPLETED, {
            levelId: this.levelConfig.id,
            score: finalScore
        });

        const levelManager = gameRegistry.getService('levelManager');
        const levelNumber =
            levelManager?.getLevelNumber(this.levelConfig.id, { includeUnpublished: true }) ?? '';
        const nextLevel = completion.unlockedNextId
            ? levelManager?.getLevelById(completion.unlockedNextId)
            : null;
            console.log('Unlocked Next ID:', completion.unlockedNextId);
console.log('Next Level Object:', nextLevel);

        this.levelCompletePopup = new LevelCompletePopup(this, {
            levelNumber,
            levelName: this.levelConfig.name,
            shieldsCollected: this.scoreSystem.shieldsCollected,
            hullPercent,
            score: finalScore,
            completionTime,
            nextLevel,
            onNextLevel: () => {
    this.assetManager?.playSfx('ui_click');
    this.levelCompletePopup?.destroy();
    this.levelCompletePopup = null;

    if (nextLevel) {
        this.scene.start('GameplayScene', { levelId: nextLevel.id });
    }
},
            onReplay: () => {
                this.assetManager?.playSfx('ui_click');
                this.levelCompletePopup?.destroy();
                this.levelCompletePopup = null;
                this.scene.restart({ levelId: this.levelConfig.id });
            },
            onMainMenu: () => {
                this.assetManager?.playSfx('ui_click');
                this.levelCompletePopup?.destroy();
                this.levelCompletePopup = null;
                this.scene.start('MenuScene', { view: 'main' });
            }
        });
    }

    _triggerDefeat(reason) {
        if (this.isEnded) return;
        this.isEnded = true;
        this.spaceship?.freeze();
        this.timerSystem?.pause();
        this.assetManager?.playSfx('fail');

        gameEvents.emit(GAME_EVENTS.LEVEL_FAILED, {
            levelId: this.levelConfig.id,
            reason
        });

        const goToGameOver = () => {
            this.scene.start('GameOverScene', {
                levelId: this.levelConfig.id,
                levelName: this.levelConfig.name,
                reason,
                shieldsCollected: this.scoreSystem.shieldsCollected
            });
        };

        const shouldSuction =
            this.blackHole &&
            this.levelConfig.blackHole?.suctionOnFail !== false &&
            this.levelConfig.visualEffects?.suctionAnimation !== false;

        if (shouldSuction) {
            const targets = [
                this.spaceship.sprite,
                ...(this.obstacleManager ? this.obstacleManager.getAllSprites().slice(0, 10) : [])
            ];
            this.blackHole.playSuctionAnimation(targets, goToGameOver);
        } else {
            this.time.delayedCall(400, goToGameOver);
        }
    }

    _renderInvalidLevelError(message) {
        const w = GAME_SETTINGS.width;
        const h = GAME_SETTINGS.height;
        this.cameras.main.setBackgroundColor('#0f0514');
        this.add
            .text(w / 2, h / 2 - 40, 'LEVEL CONFIGURATION ERROR', {
                fontSize: '26px',
                fontStyle: 'bold',
                color: '#ef4444'
            })
            .setOrigin(0.5);
        this.add
            .text(w / 2, h / 2 + 10, message, {
                fontSize: '15px',
                color: '#fca5a5',
                wordWrap: { width: 640 },
                align: 'center'
            })
            .setOrigin(0.5);
        const backBtn = this.add
            .text(w / 2, h / 2 + 85, 'RETURN TO MENU', {
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#00e5ff',
                backgroundColor: '#1e293b',
                padding: { x: 18, y: 9 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });
        backBtn.on('pointerdown', () => this.scene.start('MenuScene'));
    }

    cleanup() {
        for (const unsub of this._unsubscribers) {
            unsub();
        }
        this._unsubscribers = [];

       for (const mech of (this.activeMechanics || [])) {
    try {
        mech.destroy?.();
    } catch (error) {
        console.error(`Mechanic cleanup failed: ${mech.name}`, error);
    }
}
this.activeMechanics = [];
        this.collisionSystem?.destroy();
        this.hud?.destroy();
        this.pauseMenu?.destroy();
        this.levelCompletePopup?.destroy();
        this.spaceship?.destroy();
        this.blackHole?.destroy();
        this.exitPortal?.destroy();
        this.obstacleManager?.destroy();
        this.shieldManager?.destroy();
        this._resetRefs();
    }
}
