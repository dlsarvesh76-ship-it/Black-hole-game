import Phaser from 'phaser';
import { GAME_SETTINGS } from '../config/gameSettings.js';
import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';
import { distanceBetween, findSafeSpawnPoint } from '../utils/helpers.js';

/**
 * Registry of pluggable gameplay mechanics.
 * Each mechanic implements init(scene, config, context), update(time, delta), and destroy().
 * New mechanics can be registered here without modifying GameplayScene.
 */
class MechanicRegistry {
    constructor() {
        this._factories = new Map();
    }

    register(name, factoryFn) {
        this._factories.set(name, factoryFn);
    }

    has(name) {
        return this._factories.has(name);
    }

    createEnabledMechanics(scene, levelConfig, context) {
        const active = [];
        const mechanicsConfig = levelConfig.mechanics || {};

        for (const [key, mechSettings] of Object.entries(mechanicsConfig)) {
            if (!mechSettings || mechSettings.enabled !== true) continue;
            const factory = this._factories.get(key);
            if (!factory) continue;

            const instance = factory(mechSettings, levelConfig, context);
            if (instance) {
                instance.name = key;
                if (typeof instance.init === 'function') {
                    instance.init(scene, mechSettings, context);
                }
                active.push(instance);
            }
        }
        return active;
    }
}

export const mechanicRegistry = new MechanicRegistry();

// --- Built-in Pluggable Mechanics ---

// 1. Speed Boost Pads
mechanicRegistry.register('speedBoosts', (settings, levelConfig, context) => {
    const pads = [];
    let group = null;
    let boostTimer = null;

    return {
        init(scene) {
            const count = settings.count ?? 2;
            const boostMult = settings.boostMultiplier ?? 1.65;
            const durationMs = settings.durationMs ?? 2500;
            group = scene.physics.add.group();

            const exclusions = [
                { x: levelConfig.playerSpawn.x, y: levelConfig.playerSpawn.y, radius: 90 },
                ...(levelConfig.blackHole?.enabled
                    ? [{ x: levelConfig.blackHole.x, y: levelConfig.blackHole.y, radius: 110 }]
                    : [])
            ];

            for (let i = 0; i < count; i++) {
                const pt = findSafeSpawnPoint({
                    width: GAME_SETTINGS.width,
                    height: GAME_SETTINGS.height,
                    padding: 60,
                    exclusions
                });
                const pad = group.create(pt.x, pt.y, 'boost_pad');
                pad.setCircle(14, 4, 4);
                scene.tweens.add({
                    targets: pad,
                    scale: { from: 0.9, to: 1.15 },
                    duration: 700,
                    yoyo: true,
                    repeat: -1
                });
                pads.push(pad);
            }

            context.collisionSystem.registerOverlap(context.spaceship.sprite, group, (_ship, pad) => {
                if (!pad.active) return;
                pad.disableBody(true, true);
                context.spaceship.applySpeedMultiplier(boostMult);
                context.assetManager.playSfx('boost');
                gameEvents.emit(GAME_EVENTS.BOOST_ACTIVATED, { multiplier: boostMult, durationMs });

                if (boostTimer) boostTimer.remove(false);
                boostTimer = scene.time.delayedCall(durationMs, () => {
                    context.spaceship?.applySpeedMultiplier(1);
                    if (pad && !context.isEnded) {
                        const nextPt = findSafeSpawnPoint({
                            width: GAME_SETTINGS.width,
                            height: GAME_SETTINGS.height,
                            padding: 60,
                            exclusions
                        });
                        pad.enableBody(true, nextPt.x, nextPt.y, true, true);
                    }
                });
            });
        },
        update() {},
        destroy() {
            if (boostTimer) boostTimer.remove(false);
            if (group && group.children) {
                group.clear(true, true);
            }
            group = null;
            pads.length = 0;
        }
    };
});

// 2. Solar Storms (periodic radiation wind pushing the spaceship)
mechanicRegistry.register('solarStorms', (settings, _levelConfig, context) => {
    let elapsed = 0;
    let stormActive = false;
    let stormDir = { x: 1, y: 0 };
    let overlay = null;
    let label = null;

    return {
        init(scene) {
            overlay = scene.add
                .rectangle(GAME_SETTINGS.width / 2, GAME_SETTINGS.height / 2, GAME_SETTINGS.width, GAME_SETTINGS.height, 0xf97316, 0)
                .setDepth(5);
            label = scene.add
                .text(GAME_SETTINGS.width / 2, 110, 'SOLAR STORM SURGE!', {
                    fontSize: '15px',
                    fontStyle: 'bold',
                    color: '#fb923c'
                })
                .setOrigin(0.5)
                .setAlpha(0)
                .setDepth(20);
        },
        update(_time, delta) {
            const interval = settings.intervalMs ?? 8000;
            const duration = settings.durationMs ?? 2500;
            const force = (settings.force ?? 140) * (context.effectiveParams?.hazardIntensity ?? 1);
            elapsed += delta;

            const cyclePos = elapsed % interval;
            const shouldBeActive = cyclePos >= interval - duration;

            if (shouldBeActive && !stormActive) {
                stormActive = true;
                const angle = Math.random() * Math.PI * 2;
                stormDir = { x: Math.cos(angle), y: Math.sin(angle) };
                if (overlay) overlay.setFillStyle(0xf97316, 0.12);
                if (label) label.setAlpha(1);
            } else if (!shouldBeActive && stormActive) {
                stormActive = false;
                if (overlay) overlay.setFillStyle(0xf97316, 0);
                if (label) label.setAlpha(0);
            }

            if (stormActive && context.spaceship?.sprite?.body) {
                const body = context.spaceship.sprite.body;
                body.velocity.x += stormDir.x * force * (delta / 1000);
                body.velocity.y += stormDir.y * force * (delta / 1000);
            }
        },
        destroy() {
            if (overlay) overlay.destroy();
            if (label) label.destroy();
        }
    };
});

// 3. Laser Barriers (cycling hazard beams)
mechanicRegistry.register('laserBarriers', (settings, _levelConfig, context) => {
    const lasers = [];
    let timer = 0;
    let active = true;

    return {
        init(scene) {
            const count = settings.count ?? 1;
            for (let i = 0; i < count; i++) {
                const x = 250 + ((i + 1) * (GAME_SETTINGS.width - 420)) / (count + 1);
                const y = 140 + (i % 2) * 320;
                const beam = scene.add.rectangle(x, y, 10, 170, 0xef4444, 0.85).setDepth(6);
                scene.physics.add.existing(beam, true);
                lasers.push(beam);

                context.collisionSystem.registerOverlap(context.spaceship.sprite, beam, () => {
                    if (active) {
                        context.handleHazardCollision('Laser Barrier');
                    }
                });
            }
        },
        update(_time, delta) {
            const cycleMs = settings.cycleMs ?? 3000;
            timer += delta;
            const nextActive = Math.floor(timer / (cycleMs / 2)) % 2 === 0;
            if (nextActive !== active) {
                active = nextActive;
                for (const beam of lasers) {
                    beam.setAlpha(active ? 0.85 : 0.15);
                }
            }
        },
        destroy() {
            for (const beam of lasers) {
                beam.destroy();
            }
            lasers.length = 0;
        }
    };
});

// 4. Wormholes (paired teleportation portals)
mechanicRegistry.register('wormholes', (settings, _levelConfig, context) => {
    const portals = [];
    let cooldownUntil = 0;

    return {
        init(scene) {
            const pairs =
                settings.pairs && settings.pairs.length > 0
                    ? settings.pairs
                    : [{ a: { x: 220, y: 120 }, b: { x: 680, y: 480 } }];

            for (const pair of pairs) {
                const spriteA = scene.physics.add.sprite(pair.a.x, pair.a.y, 'wormhole_ring');
                const spriteB = scene.physics.add.sprite(pair.b.x, pair.b.y, 'wormhole_ring');
                spriteA.setCircle(22, 6, 6);
                spriteB.setCircle(22, 6, 6);

                scene.tweens.add({
                    targets: [spriteA, spriteB],
                    angle: 360,
                    duration: 3200,
                    repeat: -1
                });

                portals.push(spriteA, spriteB);

                context.collisionSystem.registerOverlap(context.spaceship.sprite, spriteA, () => {
                    if (scene.time.now < cooldownUntil) return;
                    cooldownUntil = scene.time.now + 1400;
                    context.spaceship.sprite.setPosition(pair.b.x, pair.b.y);
                    context.assetManager.playSfx('wormhole');
                });

                context.collisionSystem.registerOverlap(context.spaceship.sprite, spriteB, () => {
                    if (scene.time.now < cooldownUntil) return;
                    cooldownUntil = scene.time.now + 1400;
                    context.spaceship.sprite.setPosition(pair.a.x, pair.a.y);
                    context.assetManager.playSfx('wormhole');
                });
            }
        },
        update() {},
        destroy() {
            for (const p of portals) p.destroy();
            portals.length = 0;
        }
    };
});

// 5. Magnetic Fields (localized shield-attracting or ship-deflecting zones)
mechanicRegistry.register('magneticFields', (settings, _levelConfig, context) => {
    const visuals = [];
    const zones =
        settings.zones && settings.zones.length > 0
            ? settings.zones
            : [{ x: 320, y: 200, radius: 110, force: 90 }];

    return {
        init(scene) {
            for (const z of zones) {
                const ring = scene.add
                    .circle(z.x, z.y, z.radius, 0x38bdf8, 0.08)
                    .setStrokeStyle(1.5, 0x38bdf8, 0.45)
                    .setDepth(2);
                visuals.push(ring);
            }
        },
        update(_time, delta) {
            const ship = context.spaceship?.sprite;
            if (!ship?.body) return;
            for (const z of zones) {
                const dist = distanceBetween(ship.x, ship.y, z.x, z.y);
                if (dist > 4 && dist <= z.radius) {
                    const dx = (z.x - ship.x) / dist;
                    const dy = (z.y - ship.y) / dist;
                    const force = (z.force ?? 90) * (delta / 1000);
                    ship.body.velocity.x += dx * force;
                    ship.body.velocity.y += dy * force;
                }
            }
        },
        destroy() {
            for (const v of visuals) v.destroy();
            visuals.length = 0;
        }
    };
});

// 6. Space Debris (drifting small hazards)
mechanicRegistry.register('spaceDebris', (settings, levelConfig, context) => {
    let group = null;

    return {
        init(scene) {
            const count = settings.count ?? 5;
            group = scene.physics.add.group();
            const exclusions = [
                { x: levelConfig.playerSpawn.x, y: levelConfig.playerSpawn.y, radius: 90 }
            ];

            for (let i = 0; i < count; i++) {
                const pt = findSafeSpawnPoint({
                    width: GAME_SETTINGS.width,
                    height: GAME_SETTINGS.height,
                    padding: 40,
                    exclusions
                });
                const debris = group.create(pt.x, pt.y, 'debris_chunk');
                debris.setBounce(1, 1);
                debris.setCollideWorldBounds(true);
                debris.setVelocity(
                    Phaser.Math.Between(-90, 90),
                    Phaser.Math.Between(-90, 90)
                );
                debris.setAngularVelocity(Phaser.Math.Between(-120, 120));
            }

            context.collisionSystem.registerOverlap(context.spaceship.sprite, group, () => {
                context.handleHazardCollision('Space Debris');
            });
        },
        update() {},
        destroy() {
            if (group && group.children) {
                group.clear(true, true);
            }
            group = null;
        }
    };
});
