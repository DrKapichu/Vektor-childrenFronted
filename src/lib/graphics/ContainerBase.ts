import { Container } from "pixi.js";
import { IBehaviorManager } from "./behaviors/IBehaviorManager";
import { BehaviorManager } from "./behaviors/BehaviorManager";
import { RectangleUtils } from "../../utilsPixi";

// export interface IDisposable {
//     dispose(): void;
// }

export class ContainerBase extends Container { // implements IDisposable
    protected isDisposed: boolean = false;
    protected _components: IBehaviorManager;

    constructor() {
        super();
        this._components = new BehaviorManager(this);
    }

    get components() { return this._components };

    dispose() {
        if (this.isDisposed) return;
        for (let i = this.children.length -1; i >= 0; i--) {
            const child = this.children[i];
            (<any>child).dispose && (<any>child).dispose();
            //this.removeChildAt(i);
        }

        if (this.parent) {
            this.parent.removeChild(this);
        }
        this.isDisposed = true;
    }
    removeAllChildren() {
        for (let i = this.children.length -1; i >= 0; i--) {
            this.removeChildAt(i);
        }
    }
    disposeAllChildren() {
        const copy = [...this.children];
        this.removeAllChildren();
        for (const child of copy) {
            if (child instanceof ContainerBase) {
                child.dispose();
            }
        }
    }
    update(delta: number) {
        this._components.update(delta);
    }

    setRelativePivot(value: number | { x: number, y: number} = 0.5) {
        if (typeof value === "number") value = { x: value, y: value };
        const p = RectangleUtils.getPoint(this.getLocalBounds(), value);
        this.pivot = p;
    }
}
// export abstract class ContainerBase {
//     children: ContainerBase[] = [];
//     addChildAt(item: ContainerBase, index: number) {
//         const result = (index > 0 ? this.children.slice(0, Math.max(0, index - 1)) : [])
//             .concat([item])
//             .concat(this.children.slice(index));
//         this.children = result;
//     }
//     addChild(item: ContainerBase) {
//         this.children.push(item);
//     }
//     getChildAt(index: number) {
//         return this.children[index];
//     }
//     removeChild(item: ContainerBase) {
//         this.children = this.children.filter(o => o != item);
//     }
//     name: string = "";
//     parent: ContainerBase | null = null;
//     alpha: number = 1;
//     visible: boolean = true;
//     rotation: number = 0;

//     y: number = 0;
//     x: number = 0;
//     get position(): Point { return { x: this.x, y: this.y }; }
//     set position(value: Point) { this.x = value.x; this.y = value.y; };

//     scale: Point = { x: 0, y: 0 };
//     width: number = 0;
//     height: number = 0;

//     set uniformScale(value: number) { this.scale.x = value; this.scale.y = value; }
//     getLocalBounds() { return { x: 0, y: 0, width: 0, height: 0 } as Rectangle; }
//     isDisposed: boolean = false;
//     update(delta: number) {}

//     dispose() { this.isDisposed = true; }
// }
