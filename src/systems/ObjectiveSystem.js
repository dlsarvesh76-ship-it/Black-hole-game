import { GAME_EVENTS, gameEvents } from '../core/EventManager.js';

/**
 * Evaluates single or composite level objectives (AND / OR combinations).
 */
export class ObjectiveSystem {
    constructor(objectives = [], mode = 'ALL', effectiveOverrides = {}) {
        this.mode = mode === 'ANY' ? 'ANY' : 'ALL';
        this._allCompleteEmitted = false;
        this.objectives = objectives.map((obj, index) => {
            let target = obj.target;
            if (obj.type === 'collect_shields' && effectiveOverrides.targetShields) {
                target = effectiveOverrides.targetShields;
            }
            return {
                id: obj.id || `obj_${index}`,
                type: obj.type,
                target,
                label: obj.label || null,
                completed: obj.type === 'avoid_collisions',
                progress: 0
            };
        });
        this.state = {
            shieldsCollected: 0,
            reachedExit: false,
            elapsedSeconds: 0,
            collisions: 0,
            obstaclesDestroyed: 0
        };
    }

    updateState(partialState) {
        Object.assign(this.state, partialState);
        let changed = false;

        for (const obj of this.objectives) {
            const prevCompleted = obj.completed;
            const prevProgress = obj.progress;

            switch (obj.type) {
                case 'collect_shields':
                    obj.progress = this.state.shieldsCollected;
                    obj.completed = this.state.shieldsCollected >= obj.target;
                    break;
                case 'reach_exit':
                case 'reach_destination':
                    obj.progress = this.state.reachedExit ? 1 : 0;
                    obj.completed = Boolean(this.state.reachedExit);
                    break;
                case 'survive_duration':
                    obj.progress = Math.min(obj.target, this.state.elapsedSeconds);
                    obj.completed = this.state.elapsedSeconds >= obj.target;
                    break;
                case 'avoid_collisions': {
                    const maxAllowed = typeof obj.target === 'number' ? obj.target : 0;
                    obj.progress = this.state.collisions;
                    obj.completed = this.state.collisions <= maxAllowed;
                    break;
                }
                case 'destroy_obstacles':
                    obj.progress = this.state.obstaclesDestroyed;
                    obj.completed = this.state.obstaclesDestroyed >= obj.target;
                    break;
                default:
                    break;
            }

            if (prevCompleted !== obj.completed || prevProgress !== obj.progress) {
                changed = true;
            }
        }

        if (changed) {
            const allComplete = this.isComplete();
            gameEvents.emit(GAME_EVENTS.OBJECTIVE_UPDATED, {
                objectives: this.getObjectivesSnapshot(),
                allComplete
            });
            if (allComplete && !this._allCompleteEmitted) {
                this._allCompleteEmitted = true;
                gameEvents.emit(GAME_EVENTS.OBJECTIVES_ALL_COMPLETE, {
                    objectives: this.getObjectivesSnapshot()
                });
            }
        }

        return this.isComplete();
    }

    /**
     * Returns true when all non-exit objectives are complete (so the exit portal can unlock).
     */
    areExitPrerequisitesMet() {
        const nonExit = this.objectives.filter(
            (o) => o.type !== 'reach_exit' && o.type !== 'reach_destination'
        );
        if (nonExit.length === 0) return true;
        if (this.mode === 'ANY') {
            return nonExit.some((o) => o.completed);
        }
        return nonExit.every((o) => o.completed);
    }

    isComplete() {
        if (this.objectives.length === 0) return false;
        if (this.mode === 'ANY') {
            return this.objectives.some((o) => o.completed);
        }
        return this.objectives.every((o) => o.completed);
    }

    getObjectivesSnapshot() {
        return this.objectives.map((o) => ({
            ...o,
            text: this.formatObjectiveText(o)
        }));
    }

    formatObjectiveText(obj) {
        if (obj.label) return obj.label;
        switch (obj.type) {
            case 'collect_shields':
                return `Shields: ${Math.min(obj.progress, obj.target)}/${obj.target}`;
            case 'reach_exit':
                return obj.completed ? 'Exit Portal: Reached' : 'Reach Exit Portal';
            case 'reach_destination':
                return obj.completed ? 'Destination: Reached' : `Reach ${obj.target || 'Destination'}`;
            case 'survive_duration':
                return `Survive: ${Math.floor(obj.progress)}/${obj.target}s`;
            case 'avoid_collisions':
                return `Collisions: ${obj.progress}/${obj.target ?? 0} max`;
            case 'destroy_obstacles':
                return `Destroy Obstacles: ${obj.progress}/${obj.target}`;
            default:
                return obj.type;
        }
    }
}
