import { Container } from "pixi.js";
import { IBehaviorManager } from "./IBehaviorManager";
import { IBehavior } from "./IBehavior";
import { ObjectUtils } from "../../../logiclib/utils";


export class BehaviorManager implements IBehaviorManager {
    parent: Container;
    _components: IBehavior[] = [];
    get components() { return this._components; }

    constructor(parent: Container) {
        this.parent = parent;
    }

    addComponent(component: IBehavior) {
        const componentIndex = this._components.indexOf(component);
        if (componentIndex != -1)
            return;
        this._components.push(component);
        if (component.manager !== this)
            component.manager = this;
        if (component.parent !== this.parent)
            component.parent = this.parent;
        component.onAdded(this);
    }

    removeComponent(component: IBehavior) {
        const componentIndex = this._components.indexOf(component);
        if (componentIndex == -1)
            return;
        const removedComponents = this._components.splice(componentIndex);
        for (let i = 0; i < removedComponents.length; i++) {
            if (!removedComponents[i])
                continue;
            if (removedComponents[i].manager != this)
                continue;
            removedComponents[i].manager = undefined;
            // if (component.parent == this.parent)
            //     component.parent = undefined;
        }
        component.onRemoved(this);
    }

    // getComponentsOfType<T>(type: Function): T[] {
    //     this._components.filter(o => ObjectUtils.isOfType(type))
    // }

    getComponentsOfTypeName(T: string): any[] {
        return this._components.filter(o => ObjectUtils.getClassName(o) == T);
    }

    getComponents(): IBehavior[] { return this._components; }

    update(delta: number) {
        for (const c of this._components) {
            if ((<any>c).update) (<any>c).update(delta);
        }
    }

    dispose() {
        if (this._components != null) {
            for (let i = this._components.length - 1; i > -1; i--) {
                if (this._components[i].dispose != null) {
                    this._components[i].dispose();
                }
                // this.components[i] = null;
            }
        }
        this._components = [];
        // this.parent = null;
    }
}
