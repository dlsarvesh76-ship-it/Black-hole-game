/**
 * Centralized Phaser physics overlap & collision wiring for GameplayScene.
 */
export class CollisionSystem {
    constructor(scene) {
        this.scene = scene;
        this._colliders = [];
    }

    registerOverlap(objectA, objectB, callback, context = this.scene) {
        if (!objectA || !objectB || !this.scene?.physics) return null;
        const collider = this.scene.physics.add.overlap(objectA, objectB, callback, null, context);
        this._colliders.push(collider);
        return collider;
    }

    registerCollider(objectA, objectB, callback = null, context = this.scene) {
        if (!objectA || !objectB || !this.scene?.physics) return null;
        const collider = this.scene.physics.add.collider(objectA, objectB, callback, null, context);
        this._colliders.push(collider);
        return collider;
    }

    destroy() {
        const world = this.scene?.physics?.world;
        if (world) {
            for (const collider of this._colliders) {
                if (collider) {
                    world.removeCollider(collider);
                }
            }
        }
        this._colliders = [];
        this.scene = null;
    }
}
