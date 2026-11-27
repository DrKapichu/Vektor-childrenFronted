import { ContainerChild } from "pixi.js";
import { ContainerBase } from "../ContainerBase";
import { RectangleUtils } from "../../../utilsPixi";

export type Alignment = "NONE" | "MIN" | "MAX" | "CENTER"; // NOTE: LEFT->MIN RIGHT->MAX

export abstract class HVList extends ContainerBase {
    private _autoUpdate = true;
    private _gap = 0;
    private _align: Alignment = "NONE";

    constructor(gap: number = 0, align: Alignment = "NONE", private maxSizeBeforeNewRow = -1) { // protected maxSize?: number
        super();
        this._gap = gap;
        this._align = align;
        this.autoUpdateLayout();
    }
    get autoUpdate() { return this._autoUpdate; }
    set autoUpdate(value: boolean) {
        this._autoUpdate = value;
        // if (value) this.autoUpdateLayout();
    }

    get gap() { return this._gap; }
    set gap(value: number) {
        this._gap = value;
        this.autoUpdateLayout();
    }

    get align() { return this._align; }
    set align(value: Alignment) {
        this._align = value;
        this.autoUpdateLayout();
    }

    addChild<U extends ContainerChild[]>(...children: U) { // :U[0];
    //addChild<U extends (Container | IRenderLayer)[]>(...children: U) {
        return this.doUpdateReturn(() => super.addChild(...children));
    }
    addChildAt<U extends ContainerChild>(child: U, index: number) { // :U[0];
    // addChildAt<U extends (ContainerChild | IRenderLayer)>(child: U, index: number) {
        return this.doUpdateReturn(() => super.addChildAt(child, index));
    }
    removeChild<U extends (ContainerChild)[]>(...children: U) {
    // removeChild<U extends (ContainerChild | IRenderLayer)[]>(...children: U) {
        return this.doUpdateReturn(() => super.removeChild(...children));
    }
    removeAllChildren() {
        return this.doUpdateReturn(() => {
            for (let i = this.children.length -1; i >= 0; i--) {
                this.removeChildAt(i);
            }
        });
    }
    private doUpdateReturn<T>(f: () => T) {
        const r = f();
        if (this._autoUpdate) { this.updateLayout(); }
        return r;
    }

    autoUpdateLayout() { if (this._autoUpdate) { this.updateLayout(); } }
    abstract updateLayout(): void;

    updateLayoutGeneral(primaryIsX: boolean) {
        let offset = { x: 0, y: 0 };
        let largest = { x: 0, y: 0 };

        // console.log("updateLayoutGeneral");
        const getSize = (a: { width: number, height: number}, primary: boolean) => primary == primaryIsX ? a.width : a.height;
        const get = (a: {x: number, y: number}, primary: boolean) => primary == primaryIsX ? a.x : a.y;
        const set = (a: {x: number, y: number}, primary: boolean, value: number) => { if (primary == primaryIsX) a.x = value; else a.y = value; }
        const add = (a: {x: number, y: number}, primary: boolean, value: number) => set(a, primary, get(a, primary) + value); 

        this.children.forEach(o => {
            o.getBounds(false);
            const bounds = RectangleUtils.multiplyReturn(o.getLocalBounds().rectangle, o.scale);
            // TODO: a way to get bounds relative to parent..?
            let next = get(offset, true) - get(bounds, true);
            if (this.maxSizeBeforeNewRow > 0 && next > this.maxSizeBeforeNewRow) {
                set(offset, true, 0);
                add(offset, false, get(largest, false) + this.gap);
                // TODO: doesn't work 
                //console.log("oaoao", next, largest, offset, get(largest, false));
                next = get(offset, true) - get(bounds, true);
            }
            set(o.position, true, next);
            set(o.position, false, get(offset, false));

            add(offset, true, get(o.scale, true) + getSize(bounds, true) + this.gap);
            set(largest, false, Math.max(getSize(bounds, false) * get(o.scale, false), get(largest, false)));
            set(largest, true, Math.max(getSize(bounds, true) * get(o.scale, true), get(largest, true)));
        });
        
        if (this.align == "CENTER") {
            this.children.forEach(o => {
                const bounds = o.getLocalBounds();
                set(o.position, false, get(largest, false) * 0.5 - getSize(bounds, false) * get(o.scale, false) * 0.5 - get(bounds, false));
                // o.position.x = largest * 0.5 - bounds.width * o.scale.x * 0.5 - bounds.x;
            });
        }
    }
}


