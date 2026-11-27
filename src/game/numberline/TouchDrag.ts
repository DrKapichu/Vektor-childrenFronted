import { Bounds, EventEmitter, FederatedPointerEvent, Point, Rectangle } from "pixi.js";
import { Logger } from "../../lib/Logger";
import { App } from "../../App";
import { RectangleUtils } from "../../utilsPixi";
import { SceneRoot } from "../../lib/graphics/SceneRoot";

export type TouchActionTypes = 'start' | 'move' | 'end' | 'cancel';

export class TouchDrag {
    private touchIds: number[] = [];
    public startLoc?: Point;
    public static debug = false;

    public static deviceTouchDetectArea: Rectangle;
    constructor(private ee: EventEmitter, private callback: (type: TouchActionTypes, ptGlobal: Point) => void) {
        //this.bindEvents(true, ["touchstart", "mousedown"], this.onStart, false);
        this.bindUnbindDownEvents(true);
        if (!TouchDrag.deviceTouchDetectArea) {
            //On iOS, we will get a DragEnd event when "outside" (not really according to the reported coordinates!) the screen
            //EXCEPT when on the right side, where there will be no event at all, and then when finger comes back on-screen again we get a touchend event
            //TODO: can we compensate for this? - if outside-right, set flag, when touchend happens, "fake" it into a touchstart
            //NOTE: If we drag out, release, then click...
            //   on the interactive object: DragEnd / DragStart
            //   anywhere but on the interactive object*
            //iPad 2 no tracking at y >= 762
            //iPad ? no tracking at y >= 760, x >= 1022
            const stage = { width: App.instance.rendererManager.stageWidth, height: App.instance.rendererManager.stageHeight, scale: App.instance.rendererManager.stageScale };
            const rctBounds = RectangleUtils.multiplyReturn(new Rectangle(0, 0, stage.width, stage.height), stage.scale);
            this.log(`stage w:${stage.width} h:${stage.height} scale:${stage.scale} Device stage bounds:${rctBounds.toString()}`);
            RectangleUtils.expand(rctBounds, -1 * App.instance.rendererManager.stageScale);

            if (false) { //TODO: DeviceEx.instance.platformDefined === DevicePlatform.iOS) {
                if (stage.scale === 1) {
                    rctBounds.height -= 5 * stage.scale;
                } else if (App.instance.rendererManager.stageScale === 2) {
                    rctBounds.width -= 1 * stage.scale;
                    rctBounds.height -= 7 * stage.scale;
                }
            }
            TouchDrag.deviceTouchDetectArea = rctBounds instanceof Bounds ? rctBounds.rectangle : rctBounds;
        }
    }

    private log(...messages: any[]) {
        if (TouchDrag.debug) { Logger.info(messages); }
    }

    public dispose() {
        // this.callback = null;
        this.bindUnbindDownEvents(false);
        this.bindUnbindUpEvents(false);
        this.stopDrag();
    }

    private makeCallback(type: TouchActionTypes, ptGlobal: Point) {
        if (this.callback) {
            this.callback(type, ptGlobal);
        }
    }

    public stopDrag() {
        this.startLoc = undefined;
        this.log("remove bindings");
        this.bindUnbindUpEvents(false);
    }

    private static getTouches(d: FederatedPointerEvent): any[] {
        return (<any>d.data.originalEvent).touches;
    }
    private static getChangedTouches(d: FederatedPointerEvent): any[] {
        return (<any>d.data.originalEvent).changedTouches;
    }

    private onStart(d: FederatedPointerEvent) { // PIXI.interaction.InteractionEvent
        this.log("DragStart: " + (!!this.startLoc) + " " + d.type);

        if (this.startLoc) {
            //On iPad2 at least, if we touch with 2nd finger, drag down/out, then 1st down/out, we will get no end event
            //when we try again, we'll get a new identifier
            const ts = TouchDrag.getTouchEventArray(TouchDrag.getTouches(d));
            if (ts.length == 0) {
                return;
            } else {
                this.log("Touches: " + ts.map(_ => "" + _.identifier + " " + _.clientX).join(" -- "));
                const primary = ts.find(_ => _.identifier == this.touchIds[0]);
                if (primary) {
                    return;
                }
            }
        }
        this.touchIds = [];
        const ptDOM = this.getFirstTouchPoint(d) || new Point(0, 0);

        this.startLoc = ptDOM;
        this.makeCallback("start", ptDOM);

        this.bindUnbindUpEvents(true);
    }

    private bindUnbindDownEvents(add: boolean) {
        for (const type of ["mousedown", "pointerdown", "touchstart"]) {
            if (add)
                this.ee.addListener(type, e => this.onStart(e as FederatedPointerEvent));
            else
                this.ee.removeListener(type, e => this.onStart(e as FederatedPointerEvent));
        }
        // App.instance.bindUnbindStageEvents(add, ["mousedown", "pointerdown", "touchstart"], 
        //     e => this.onStart(e as FederatedPointerEvent));
    }

    private bindUnbindUpEvents(add: boolean) {
        //const onEnd = (e: FederatedPointerEvent | FederatedWheelEvent) => this.onEnd(e as FederatedPointerEvent);
        App.instance.bindUnbindStageEvents(add, ["mouseup", "pointerup", "touchend", "mouseupoutside", "pointerupoutside"], 
            e => this.onEnd(e as FederatedPointerEvent));
        App.instance.bindUnbindStageEvents(add, ["touchcancel"], 
            e => this.onCancel(e as FederatedPointerEvent));
    }

    update(delta: number) {
        if (!this.startLoc) return;
        let g = SceneRoot.instance.pointerPosition;
        // hm, are we inverting the scaling done in SceneRoot.instance.pointerPosition..?
        const scale = SceneRoot.instance.parent?.scale || { x: 1, y: 1 };
        g = { x: g.x * scale.x, y : g.y * scale.y };
        this.makeCallback("move", new Point(g.x, g.y));
    }

    // private onMove(d: FederatedPointerEvent) {
    //     if (this.startLoc) {
    //         const ptDOM = this.getFirstTouchPoint(d);
    //         if (ptDOM) {
    //             this.makeCallback("move", ptDOM);
    //         }
    //     }
    // }

    private onCancel(d: FederatedPointerEvent) {
        Logger.info("DragCancel");
        const ts = TouchDrag.getTouchEventArray(TouchDrag.getChangedTouches(d));
        if (ts.length > 0) {
            Logger.info("Changed: " + ts.map(_ => "" + _.identifier + " " + _.clientX).join(" -- "));
        }
    }

    private onEnd(d: FederatedPointerEvent) {
        this.log("DragEnd ", d); // DeviceEx.instance.isTouchEnabled);
        if (this.startLoc) {
            const ptDOM = this.getFirstTouchPoint(d);
            if (!ptDOM) {
                return;
            }
            this.log("global: " + ptDOM.x + " " + ptDOM.y + " " + App.instance.rendererManager.stageWidth + " " + App.instance.rendererManager.stageHeight + " " + App.instance.rendererManager.stageScale);
            const ignoreDragEnd = false;
            if (!TouchDrag.deviceTouchDetectArea.contains(ptDOM.x, ptDOM.y)) {
                this.log("cancel!");
                this.makeCallback("cancel", ptDOM);
            } else {
                this.makeCallback("end", ptDOM);
            }
            this.stopDrag();
        }
    }

    private static getTouchEventArray(ts: any): Touch[] {
        if (!ts) {
            // TODO: DeviceEx.instance.isTouchEnabled = false;
            return [];
        }
        // TODO: DeviceEx.instance.isTouchEnabled = true;
        if (ts.constructor !== Array) {
            const tmp = <TouchList>ts;
            ts = [];
            for (let i = 0; i < tmp.length; i++) {
                ts.push(tmp.item(i));
            }
        }
        return <Touch[]>ts;
    }

    private getTouches(d: FederatedPointerEvent): Touch[] {
        const ts = TouchDrag.getTouchEventArray(TouchDrag.getChangedTouches(d));
        if (ts.length > 0) {
            ts.forEach(_ => {
                if (this.touchIds.indexOf(_.identifier) < 0) { this.touchIds.push(_.identifier); }
            });
            this.log("Changed: " + ts.map(_ => "" + _.identifier + " " + _.clientX + "," + _.clientY).join(" -- "));
        }
        return ts;
    }

    private getFirstTouchPoint(d: FederatedPointerEvent) {
        //Returns DOM root coordinates
        const touches = this.getTouches(d);
        if (touches.length) {
            if (!this.touchIds.length) {
                this.touchIds.push(touches[0].identifier);
            }
            const first = touches.find(_ => _.identifier === this.touchIds[0]);
            if (first != null) {
                throw new Error("NotImplemented");
                const ptRoot = new Point(0, 0); // TODO: InteractionSimulator.positionDOMToPIXIRoot(new Point(first.pageX, first.pageY));
                return ptRoot;
            }
            return null;
        }
        return d.global.clone();
    }
}
