import { Container, FederatedPointerEvent, Point } from "pixi.js";
import { SignalX1, SignalX1Public } from "../../../logiclib/signals";
import { Tweener } from "../../Tweener";
import { SceneRoot } from "../SceneRoot";
import { BehaviorBase } from "./BehaviorBase";
import { IDropAreaBehavior } from "./DropAreaBehavior";
import { DragDropManager } from "./DragDropManager";
import { IBehavior } from "./IBehavior";


export type ArgsDragStartEnd = { e: FederatedPointerEvent, draggable: DraggableBehavior };
export type ArgsDragMove = { delta: { x: number; y: number; }, draggable: DraggableBehavior };

export interface IDraggableBehavior extends IBehavior {
    get dragStarted(): SignalX1Public<ArgsDragStartEnd>;
    get dragMoved(): SignalX1Public<ArgsDragMove>;
    get dragEnded(): SignalX1Public<ArgsDragStartEnd>;
    get overDropArea(): IDropAreaBehavior | undefined;
    set overDropArea(value: IDropAreaBehavior | null | undefined);
    resetPosition(target?: Point): Promise<void>;

    replace(): void;
    get isReplaced(): boolean;
    get isDragged(): boolean;

    id?: string;
}

export class DraggableBehavior extends BehaviorBase implements IDraggableBehavior {
    private target: Container;
    private static panicCounter = 0;
    private static currentActiveComponent?: DraggableBehavior;

    private _dragStarted = new SignalX1<ArgsDragStartEnd>(); // SignalX2<FederatedPointerEvent, DraggableBehavior>();
    get dragStarted() { return this._dragStarted.consumer; }

    private _dragMoved = new SignalX1<ArgsDragMove>(); // SignalX2<DragMoveArg, DraggableBehavior>();
    get dragMoved() { return this._dragMoved.consumer; }

    private _dragEnded = new SignalX1<ArgsDragStartEnd>(); // SignalX2<FederatedPointerEvent, DraggableBehavior>();
    get dragEnded() { return this._dragEnded.consumer; }

    enableMultiTouch: boolean = false;
    // dragSoundId: string;
    // dropSoundId: string;
    updatePosition: boolean = true;
    originPosition: Point;
    private _isDragged: boolean = false;
    get isDragged() { return this._isDragged; }

    private get ddManager(): DragDropManager | undefined { return <DragDropManager>this.manager; }
    id?: string;
    // private startDragPos = { x: 0, y: 0 };

    // private dragMoveListener: (d: FederatedPointerEvent) => void;
    private dragEndListener: (d: FederatedPointerEvent) => void;
    private dragStartListener: (d: FederatedPointerEvent) => void;

    private _isReplaced: boolean = false;
    get isReplaced() { return this._isReplaced; }

    replaceFn?: () => void;
    replace() {
        if (this._isReplaced) return;

        this._isReplaced = true;
        this.replaceFn && this.replaceFn();
    }

    constructor(parent: Container, target: Container) {
        super(parent);
        this.target = target;

        // this.dragMoveListener = d => this.onDragMove(d);
        this.dragEndListener = d => this.onDragEnd(d);
        this.dragStartListener = d => this.onDragStart(d);

        this.target.interactive = true;
        this.target.on('mousedown', this.dragStartListener);
        this.target.on('touchstart', this.dragStartListener);
        this.originPosition = this.target.position.clone();
        // console.log("drgbh", this.dragStartListener);
    }

    private _overDropArea?: IDropAreaBehavior;
    get overDropArea(): IDropAreaBehavior | undefined { return this._overDropArea; }
    set overDropArea(value: IDropAreaBehavior | null | undefined) { this._overDropArea = value || undefined; }

    private dragId?: number;
    onDragStart(d: FederatedPointerEvent) {
        // console.log("onDragStart", d);
        if (this.enableMultiTouch ||
            DraggableBehavior.currentActiveComponent == null ||
            DraggableBehavior.currentActiveComponent.target.parent == null)
        {
            DraggableBehavior.panicCounter = 0;
            this.dragId = d.pointerId; //.data.identifier;

            //if(!this.enableMultiTouch) //Todo: This should be done?
            DraggableBehavior.currentActiveComponent = this;
            //Tweener.removeTweens(this.target);
            Tweener.removeTweens(this.target.position);
            this._isDragged = true;
            // this.startDragPos = d.getLocalPosition(this.target.parent).clone();
            if (d.pointerType === "touch") { // TODO: ugly hack
                SceneRoot.instance.pointerPosition = { x: d.globalX, y: d.globalY };
            }
            this.globalPointer = SceneRoot.instance.pointerPosition;

            // this.target.on('mouseout', this.dragMoveListener);
            // this.target.on('mousemove', this.dragMoveListener);
            // this.target.on('touchmove', this.dragMoveListener);
            this.target.on('mouseup', this.dragEndListener);
            this.target.on('mouseupoutside', this.dragEndListener);
            this.target.on('touchend', this.dragEndListener);
            this.target.on('touchendoutside', this.dragEndListener);
            //this.target.mousemove = this.target.touchmove = (d)=>this.onDragMove(d);
            //this.target.mouseup = this.target.mouseupoutside = this.target.touchend = this.target.touchendoutside = (d)=>{this.onDragEnd(d);}
            this._dragStarted.dispatch({ e: d, draggable: this }); ////this.dragStarted.dispatch(this, d);

            // PixelMagic.SoundManager.instance.playEffect(this.dragSoundId, 0.5);
        } else {
            DraggableBehavior.panicCounter++;
            if (DraggableBehavior.panicCounter > 3) {
                DraggableBehavior.panicCounter = 0;
                DraggableBehavior.currentActiveComponent.onDragEnd(d, true);
            }
        }
    }

    private globalPointer?: { x: number; y: number; };
    update(delta: number) {
        // console.log(delta, this._isDragged);
        if (!this._isDragged) return;
        const g = SceneRoot.instance.pointerPosition;

        if (this.globalPointer) {
            const diff = { x: g.x - this.globalPointer.x, y: g.y - this.globalPointer.y };
            // console.log("drag update", g, diff);
            this.updateTargetPosition(diff);
            this._dragMoved.dispatch({ delta: { x: diff.x, y: diff.y }, draggable: this});
        }

        // console.log("drag", g, this.target.getFastGlobalBounds(true));

        this.globalPointer = SceneRoot.instance.pointerPosition;
    }

    private updateTargetPosition(diff: { x: number; y: number; }) {
        if (this.updatePosition) {
            // console.log("draggable: update pos", this.target.position, diff);
            this.target.x += diff.x;
            this.target.y += diff.y;
            //this.target.position = { x: this.target.position.x + diff.x, y: this.target.position.y + diff.y };
        }
    }

    onDragMove(d: FederatedPointerEvent) {
        if (this.dragId != d.pointerId) //data.identifier
            return;
        // if (d.originalEvent.changedTouches) {
        //     if (window.device) {
        //         if (/^(iOS|iPhone|iPad)/.test(window.device.platform)) {
        //             for (let i = 0; i < d.data.originalEvent.changedTouches.length; i++) {
        //                 if (d.data.originalEvent.changedTouches[i].identifier != this.dragId)
        //                     continue;
        //                 if (d.data.originalEvent.changedTouches[i].clientX >= window.screen.height - 2) {
        //                     this.onDragEnd(d);
        //                     return;
        //                 }
        //             }
        //         }
        //     }
        // }

        // const dragPos = d.getLocalPosition(this.target.parent);
        // const diff = { x: dragPos.x - this.startDragPos.x, y: dragPos.y - this.startDragPos.y }; // dragPos.subtract(this.startDragPos);
        // this.updateTargetPosition(diff);

        // //this.dragMoved.dispatch(this, d, diff.x, diff.y); 
        // this._dragMoved.dispatch({ e: d, delta: { x: diff.x, y: diff.y } });
        // this.startDragPos = { ...dragPos };
    }

    onDragEnd(d: FederatedPointerEvent, forced?: boolean) {
        this.globalPointer = undefined;
        if (this.dragId != d.pointerId && !forced) //data.identifier
            return;
        if (DraggableBehavior.currentActiveComponent == this) {
            DraggableBehavior.currentActiveComponent = undefined;
        }
        this._isDragged = false;
        // const dragPos = d.data.getLocalPosition(this.target.parent);        
        // this.target.removeListener('mousemove', this.dragMoveListener);
        // this.target.removeListener('touchmove', this.dragMoveListener);
        this.target.removeListener('mouseup', this.dragEndListener);
        this.target.removeListener('mouseupoutside', this.dragEndListener);
        this.target.removeListener('touchend', this.dragEndListener);
        this.target.removeListener('touchendoutside', this.dragEndListener);
        //this.target.mousemove = this.target.touchmove = null;
        //this.target.mouseup = this.target.mouseupoutside = this.target.touchend = this.target.touchendoutside = null;
        this._dragEnded.dispatch({ e: d, draggable: this }); //d, this); // this.dragEnded.dispatch(this, d);

        // PixelMagic.SoundManager.instance.playEffect(this.dropSoundId, 0.5);
    }

    private _stopReset: boolean = false;
    resetPosition(moveTo?: Point): Promise<void> {
        // console.log("resetPosition", moveTo);
        if (this._stopReset) return Promise.resolve();
        this._stopReset = true; // temp because intricate signalling between mgr and areas and back..
        if (this.ddManager) {
            this.ddManager.removeFromDropArea(this, false);
        }
        this._stopReset = false;
        if (moveTo == null) moveTo = this.originPosition;
        return new Promise<void>(res => {
            res();
            if (!this._isDragged) {
                Tweener.addTween(this.target.position, {
                    x: moveTo.x,
                    y: moveTo.y,
                    time: 0.5,
                    transition: "easeInOutExpo",
                    onComplete: res
                });
            }
        });
    }

    dispose() {
        if (DraggableBehavior.currentActiveComponent == this) {
            DraggableBehavior.currentActiveComponent = undefined;
        }
        // if (this.target) {
        this.target.removeListener('mousedown', this.dragStartListener);
        this.target.removeListener('touchstart', this.dragStartListener);
        // this.target.removeListener('mousemove', this.dragMoveListener);
        // this.target.removeListener('touchmove', this.dragMoveListener);
        this.target.removeListener('mouseup', this.dragEndListener);
        this.target.removeListener('mouseupoutside', this.dragEndListener);
        this.target.removeListener('touchend', this.dragEndListener);
        this.target.removeListener('touchendoutside', this.dragEndListener);
        //this.target = undefined;
        // }
        this._dragStarted.dispose();
        this._dragMoved.dispose();
        this._dragEnded.dispose();
    }
}
export type DragMoveArg = { e?: FederatedPointerEvent; delta: { x: number; y: number; }; };

