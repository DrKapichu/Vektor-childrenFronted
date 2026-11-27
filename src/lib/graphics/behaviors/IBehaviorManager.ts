import { Container } from "pixi.js";
import { IBehavior } from "./IBehavior";


export interface IBehaviorManager {
    parent: Container;
    addComponent(component: IBehavior): void;
    removeComponent(component: IBehavior): void;
    getComponentsOfTypeName(T: string): any[];
    get components(): IBehavior[];
    dispose(): void;
    update(delta: number): void;
}
