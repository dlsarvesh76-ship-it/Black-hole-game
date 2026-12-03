/**
 * Centralized asset manager:
 * 1. Generates crisp procedural textures for spaceships, shields, asteroids, portals, Earth, and FX.
 * 2. Dynamically loads level-specific external assets on demand with graceful error handling.
 * 3. Provides procedural Web Audio API sound effects respecting user sound preferences.
 */
export class AssetManager {
    constructor(saveManager = null) {
        this.saveManager = saveManager;
        this.loadedExternalKeys = new Set();
        this.failedAssets = new Map();
        this._audioCtx = null;
        this._texturesGenerated = false;
    }

    /**
     * Generates all core procedural textures once inside BootScene.
     */
    generateCoreTextures(scene) {
        if (this._texturesGenerated || !scene?.textures) return;
        this._texturesGenerated = true;

        this._createShipTexture(scene, 'ship_default', 0x00e5ff, 0x38bdf8);
        this._createShipTexture(scene, 'ship_interceptor', 0xa855f7, 0xec4899);
        this._createShieldTexture(scene, 'shield_default', 0x00ffaa);
        this._createAsteroidTexture(scene, 'asteroid_default', 0x94a3b8, 0x475569);
        this._createAsteroidTexture(scene, 'asteroid_ice', 0x7dd3fc, 0x0284c7);
        this._createDebrisTexture(scene, 'debris_chunk');
        this._createPortalTexture(scene, 'portal_default');
        this._createEarthTexture(scene, 'earth_destination');
        this._createBoostTexture(scene, 'boost_pad');
        this._createWormholeTexture(scene, 'wormhole_ring');
        this._createParticleTexture(scene, 'particle_glow');
    }

    _createShipTexture(scene, key, primaryColor, accentColor) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        // Outer glow engine
        g.fillStyle(accentColor, 0.35);
        g.fillTriangle(4, 38, 22, 6, 40, 38);
        // Main hull
        g.fillStyle(primaryColor, 1);
        g.lineStyle(2, 0xffffff, 0.95);
        g.fillTriangle(6, 36, 22, 4, 38, 36);
        g.strokeTriangle(6, 36, 22, 4, 38, 36);
        // Cockpit
        g.fillStyle(0xe0f2fe, 0.95);
        g.fillEllipse(22, 20, 8, 12);
        // Engine nozzle
        g.fillStyle(0x38bdf8, 1);
        g.fillRect(16, 35, 12, 5);
        g.generateTexture(key, 44, 44);
        g.destroy();
    }

    _createShieldTexture(scene, key, color) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(color, 0.22);
        g.fillCircle(18, 18, 17);
        g.lineStyle(2.5, color, 1);
        g.strokeCircle(18, 18, 12);
        g.fillStyle(0xffffff, 0.9);
        g.fillCircle(18, 18, 5);
        g.generateTexture(key, 36, 36);
        g.destroy();
    }

    _createAsteroidTexture(scene, key, fillColor, shadeColor) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(fillColor, 1);
        g.lineStyle(2, 0xe2e8f0, 0.65);
        const points = [
            { x: 24, y: 3 },
            { x: 40, y: 10 },
            { x: 45, y: 26 },
            { x: 35, y: 42 },
            { x: 16, y: 44 },
            { x: 5, y: 30 },
            { x: 9, y: 12 }
        ];
        g.fillPoints(points, true);
        g.strokePoints(points, true);
        g.fillStyle(shadeColor, 0.85);
        g.fillCircle(18, 19, 5);
        g.fillCircle(31, 28, 4);
        g.fillCircle(24, 34, 3);
        g.generateTexture(key, 48, 48);
        g.destroy();
    }

    _createDebrisTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xf97316, 0.9);
        g.fillRect(4, 4, 14, 10);
        g.lineStyle(1.5, 0xfef08a, 0.9);
        g.strokeRect(4, 4, 14, 10);
        g.generateTexture(key, 22, 18);
        g.destroy();
    }

    _createPortalTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0x06b6d4, 0.25);
        g.fillCircle(40, 40, 38);
        g.lineStyle(3, 0x22d3ee, 1);
        g.strokeCircle(40, 40, 30);
        g.lineStyle(2, 0xa855f7, 0.9);
        g.strokeCircle(40, 40, 21);
        g.fillStyle(0xecfeff, 0.95);
        g.fillCircle(40, 40, 10);
        g.generateTexture(key, 80, 80);
        g.destroy();
    }

    _createEarthTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        // Atmosphere halo
        g.fillStyle(0x38bdf8, 0.25);
        g.fillCircle(48, 48, 46);
        // Ocean
        g.fillStyle(0x1d4ed8, 1);
        g.fillCircle(48, 48, 36);
        // Continents
        g.fillStyle(0x22c55e, 0.95);
        g.fillEllipse(38, 38, 22, 16);
        g.fillEllipse(58, 52, 20, 24);
        g.fillEllipse(36, 62, 14, 10);
        // Polar ice & clouds
        g.fillStyle(0xffffff, 0.75);
        g.fillEllipse(48, 16, 22, 8);
        g.fillEllipse(42, 46, 24, 6);
        g.lineStyle(2, 0x7dd3fc, 0.9);
        g.strokeCircle(48, 48, 36);
        g.generateTexture(key, 96, 96);
        g.destroy();
    }

    _createBoostTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xfacc15, 0.25);
        g.fillCircle(18, 18, 17);
        g.lineStyle(2, 0xfde047, 1);
        g.strokeCircle(18, 18, 13);
        g.fillStyle(0xfef08a, 1);
        g.fillTriangle(11, 24, 18, 9, 25, 24);
        g.generateTexture(key, 36, 36);
        g.destroy();
    }

    _createWormholeTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.lineStyle(3, 0xd946ef, 0.95);
        g.strokeCircle(28, 28, 24);
        g.lineStyle(2, 0x38bdf8, 0.9);
        g.strokeCircle(28, 28, 15);
        g.fillStyle(0x1e1b4b, 0.9);
        g.fillCircle(28, 28, 10);
        g.generateTexture(key, 56, 56);
        g.destroy();
    }

    _createParticleTexture(scene, key) {
        if (scene.textures.exists(key)) return;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff, 1);
        g.fillCircle(4, 4, 4);
        g.generateTexture(key, 8, 8);
        g.destroy();
    }

    /**
     * Loads any external assets declared on a level's `assets` map.
     * Resolves cleanly even if an external asset fails to load, recording the error.
     */
    loadLevelAssets(scene, levelConfig) {
        const assets = levelConfig?.assets;
        if (!assets || Object.keys(assets).length === 0) {
            return Promise.resolve({ loaded: [], errors: [] });
        }

        const pending = [];
        for (const [key, entry] of Object.entries(assets)) {
            const url = typeof entry === 'string' ? entry : entry?.url;
            const type = typeof entry === 'object' ? entry.type || 'image' : 'image';

            if (!url) continue;
            if (scene.textures.exists(key) || this.loadedExternalKeys.has(key)) continue;

            if (type === 'image') {
                scene.load.image(key, url);
                pending.push(key);
            } else if (type === 'audio') {
                scene.load.audio(key, url);
                pending.push(key);
            }
        }

        if (pending.length === 0) {
            return Promise.resolve({ loaded: [], errors: [] });
        }

        return new Promise((resolve) => {
            const errors = [];
            const onError = (file) => {
                const msg = `Failed to load asset "${file.key}" from "${file.url}".`;
                console.error(`[AssetManager] ${msg}`);
                this.failedAssets.set(file.key, msg);
                errors.push(msg);
            };

            scene.load.on('loaderror', onError);
            scene.load.once('complete', () => {
                scene.load.off('loaderror', onError);
                for (const key of pending) {
                    if (!this.failedAssets.has(key)) {
                        this.loadedExternalKeys.add(key);
                    }
                }
                resolve({ loaded: pending, errors });
            });
            scene.load.start();
        });
    }

    resolveTextureKey(scene, requestedKey, fallbackKey) {
        if (requestedKey && scene?.textures?.exists(requestedKey)) {
            return requestedKey;
        }
        if (requestedKey && this.failedAssets.has(requestedKey)) {
            console.warn(
                `[AssetManager] Using fallback texture "${fallbackKey}" because "${requestedKey}" failed to load.`
            );
        }
        return fallbackKey;
    }

    _getAudioContext() {
        if (typeof window === 'undefined') return null;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!this._audioCtx) {
            this._audioCtx = new AudioCtx();
        }
        if (this._audioCtx.state === 'suspended') {
            this._audioCtx.resume().catch(() => {});
        }
        return this._audioCtx;
    }

    playSfx(type) {
        const settings = this.saveManager?.getSettings();
        if (settings && settings.sfxEnabled === false) return;

        const ctx = this._getAudioContext();
        if (!ctx) return;

        const volume = settings?.masterVolume ?? 0.6;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        switch (type) {
            case 'shield':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
                gain.gain.setValueAtTime(0.18 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                osc.start(now);
                osc.stop(now + 0.16);
                break;
            case 'boost':
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(240, now);
                osc.frequency.exponentialRampToValueAtTime(760, now + 0.22);
                gain.gain.setValueAtTime(0.2 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.start(now);
                osc.stop(now + 0.24);
                break;
            case 'hit':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(160, now);
                osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
                gain.gain.setValueAtTime(0.24 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.start(now);
                osc.stop(now + 0.24);
                break;
            case 'wormhole':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(340, now);
                osc.frequency.exponentialRampToValueAtTime(1120, now + 0.25);
                gain.gain.setValueAtTime(0.18 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
                osc.start(now);
                osc.stop(now + 0.26);
                break;
            case 'victory':
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.setValueAtTime(554, now + 0.1);
                osc.frequency.setValueAtTime(659, now + 0.2);
                osc.frequency.setValueAtTime(880, now + 0.3);
                gain.gain.setValueAtTime(0.22 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
                osc.start(now);
                osc.stop(now + 0.45);
                break;
            case 'fail':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
                gain.gain.setValueAtTime(0.24 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
                osc.start(now);
                osc.stop(now + 0.46);
                break;
            default:
                osc.type = 'sine';
                osc.frequency.setValueAtTime(660, now);
                gain.gain.setValueAtTime(0.1 * volume, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.start(now);
                osc.stop(now + 0.08);
                break;
        }
    }
}
