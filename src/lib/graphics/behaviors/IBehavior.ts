import { Container } from "pixi.js";
import { IBehaviorManager } from "./IBehaviorManager";


export interface IBehavior {
    manager?: IBehaviorManager;
    parent: Container;
    onAdded(manager: IBehaviorManager): void;
    onRemoved(manager: IBehaviorManager): void;
    dispose(): void;
}
