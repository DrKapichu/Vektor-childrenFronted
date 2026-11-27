import { Container } from "pixi.js";
import { IBehavior as IBehavior } from "./IBehavior";
import { IBehaviorManager as IBehaviorManager } from "./IBehaviorManager";


export class BehaviorBase implements IBehavior {
    manager?: IBehaviorManager;
    constructor(public parent: Container, overrideInitializationSequenceInSubclass: boolean = false) {
        this.parent = parent;
        if (!overrideInitializationSequenceInSubclass) {
            this.initialize();
        }
    }
    initialize() {
        if (typeof (this.parent) === 'object'
            && typeof ((<any>this.parent).components) === 'object'
            && typeof ((<any>this.parent).components.addComponent) == 'function') {
            (<any>this.parent).components.addComponent(this);
        }
    }
    onAdded(manager: IBehaviorManager) { this.manager = manager; }
    onRemoved(manager: IBehaviorManager) { this.manager = undefined; }
    dispose() {
        if (this.manager) {
            this.manager.removeComponent(this);
        }
        // this.parent = null;
        // this.manager = null;
    }
}
