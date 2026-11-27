import { Point, Rectangle, Texture } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { Signal } from "../../lib/Signal";
import { TouchActionTypes, TouchDrag } from "./TouchDrag";
import { Settings } from "../../Settings";
import { MathUtils } from "../../logiclib/utils";
import { Logger } from "../../lib/Logger";
import { SignalX1 } from "../../logiclib/signals";
import { App } from "../../App";

export class DragHandle extends ContainerBase {
    private _moved = new SignalX1<number>();
    private _released = new SignalX1<number>();
    public get moved() { return this._moved.consumer; }
    public get released() { return this._released.consumer; }

    private bmp: SimpleBitmap;
    private handleGrabMargins = 30;
    private steps: number;

    private drag: TouchDrag;
    private allowClickOnLine = false;
    constructor(private lineWidth: number, private min: number, private max: number, private stepLength: number) {
        super();

        this.bmp = new SimpleBitmap("arrowsMarker02.png");
        this.bmp.scale = 0.5;
        this.addChild(this.bmp);

        this.alpha = 0.3;
        this.pivot.x = this.width * 0.5;
        //this.hitArea = new PIXI.Rectangle(0, -100 * 2, 65 * 2, 170 * 2);
        //this.scale.x = this.scale.y = 0.5;
        this.steps = (this.max - this.min) / this.stepLength;

        this.interactive = true;
        this.interactiveChildren = true;
        this.hitArea = new Rectangle(0, -50, this.lineWidth + 100, 150);
        this.drag = new TouchDrag(this, this.onTouch.bind(this));
    }

    update(delta: number) {
        this.drag.update(delta);
    }
    
    private onTouch(type: TouchActionTypes, ptGlobal: Point) {
        // console.log("touch", type);
        ptGlobal = ptGlobal.clone();
        const pt = this.parent == null ? ptGlobal : this.parent.toLocal(ptGlobal.clone()); //WTF - toLocal modifies the incoming Point..?
        switch (type) {
            case "start":
                if (!this.drag.startLoc) this.drag.startLoc = new Point(0, 0);
                this.drag.startLoc.x = this.calculateLinePosition(this.lastStepIndex);
                if (this.allowClickOnLine) {
                    if (this.snap(pt.x)) {
                        this._moved.dispatch(this.lastStepIndex);
                    }
                } else {
                    //if not inside handle, stop drag
                    const bounds = this.bmp.getBounds(); // Rectangle.fromPIXI(this.bmp.getBounds());
                    bounds.pad(this.handleGrabMargins, this.handleGrabMargins); //.expand(this.handleGrabMargins);
                    //TODO: use PIXI's own system to check for hit, e.g. InteractionManager.processInteractive
                    if (!bounds.containsPoint(ptGlobal.x, ptGlobal.y)) {
                        this.drag.stopDrag();
                    }
                }
                break;
            case "move":
                if (this.snap(pt.x)) {
                    this._moved.dispatch(this.lastStepIndex);
                }
                break;
            case "cancel":
                if (!this.drag.startLoc) Logger.warn("No startLoc");
                pt.x = this.drag.startLoc?.x || 0;
                this.snap(pt.x);
                //this.log("Snap back to " + this.lastStepIndex);
                this._moved.dispatch(this.lastStepIndex);
                break;
            case "end":
                this.snap(pt.x);
                this._released.dispatch(this.lastStepIndex);
                break;
        }
    }

    private lastStepIndex: number = -1;
    private snap(offsetX: number): boolean {
        offsetX /= Settings.appScale;
        offsetX = MathUtils.limitRange(offsetX, 0, this.lineWidth);

        const targetIndex = this.locX2StepIndex(offsetX);
        //console.log("target " + targetIndex, this.lastStepIndex);
        if (targetIndex == this.lastStepIndex) {
            return false;
        }
        // console.log("Snap!", targetIndex);
        this.setPosition(targetIndex);
        this.lastStepIndex = targetIndex;
        return true;
    }

    private locX2StepIndex(locX: number): number {
        return this.min + Math.round(locX / (this.lineWidth / this.steps)) * this.stepLength
    }
    public calculateLinePosition(pos: number) {
        return (pos - this.min) * (this.lineWidth / this.steps) / this.stepLength;
    }
    public setPosition(pos: number, forceVirtual: boolean = false) {
        this.bmp.x = this.calculateLinePosition(pos) - 1;
        //this.x = this.calculateLinePosition(pos) - 1;
    }
    public dispose() {
        this.bmp.dispose();
        // this.bmp = null;

        this.drag.dispose();

        this._moved.dispose();
        // this.moved = null;
        this._moved.dispose();
        // this.released = null;

        super.dispose();
    }
}
