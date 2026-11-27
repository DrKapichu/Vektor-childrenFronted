import { Graphics, Rectangle } from "pixi.js";

export class VSpace extends Graphics {
    // private _rect = new Rectangle(0, 0, 0, 0);
    constructor(protected _size: number = 0) {
        super();
    }

    get size() { //spaceSize
        return this._size;
    }

    set size(value: number) { //spaceSize
        this._size = value;
        this.clear();
        this.fill({ color: 0x000000, alpha: 0});
        const r = this.getRect();
        this.rect(r.x, r.y, r.width, r.height);
    }

    protected getRect() { return new Rectangle(0, 0, 1, this._size); }
}

export class HSpace extends VSpace {
    constructor(_size: number = 0) {
        super(_size);
    }
    protected getRect() { return new Rectangle(0, 0, this._size, 1); }
}