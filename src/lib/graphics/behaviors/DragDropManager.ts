import { Container, FederatedPointerEvent, Point } from "pixi.js";
import { IDraggableBehavior } from "./DraggableBehavior";
import { IDropAreaBehavior } from "./DropAreaBehavior";
import { SimpleBitmap } from "../SimpleBitmap";
import { Trigonometry } from "../../../utilsPixi";
import { Tweener } from "../../Tweener";
import { SceneGraph } from "../SceneGraph";
import { SignalX1 } from "../../../logiclib/signals";
import { CloudEffect } from "../../../ui/effects/ParticleExplosion";
import { BehaviorManager } from "./BehaviorManager";

// export type FilledArgs = {};
export type ContentUpdatedArgs = { manager: DragDropManager, dropArea: IDropAreaBehavior };

export class DragDropManager extends BehaviorManager { // extends BehaviorBase {
    /**
     * Dispatched when all of the DropAreas currently managed by the DragDropManager has content.
     */
    get notFilled() { return this._notFilled.consumer; }
    private _notFilled = new SignalX1<DragDropManager>();

    /**
     * Dispatched when all of the DropAreas currently managed by the DragDropManager has content.
     */
    get filled() { return this._filled.consumer; }
    private _filled = new SignalX1<DragDropManager>();
    /**
     * Dispatched when content has been added or removed to/from a DropArea.
     */
    get contentUpdated() { return this._contentUpdated.consumer; }
    private _contentUpdated = new SignalX1<ContentUpdatedArgs>();
    /**
     * Dispatched when a DraggableBehavior is released where it cant be added to a DropAreaBehavior.
     */
    failedToDropDraggable = new SignalX1<IDraggableBehavior>();
    /**
     * Should the DragDropManager try to replace DraggableComponents used by the manager?
     * @type {boolean}
     */
    replaceAlternatives: boolean = false;
    /**
     * Should the DraggableComponents dropped on a DropAreaBehavior be locked?
     * @type {boolean}
     */
    lockOnDrop: boolean = false;
    /**
     * Effect when a DraggableBehavior is dragged close to a DropAreaBehavior.
     * Currently supports: "NONE", "GHOST"
     * @type {string}
     */
    hoverEffect: "NONE" | "GHOST" = "NONE";
    private _ghostSprite?: SimpleBitmap;
    private draggableComponents: IDraggableBehavior[] = [];
    private _dropAreas: IDropAreaBehavior[] = [];

    canRemoveDropped: boolean = false;

    get draggables() { return this.draggableComponents.slice(); }
    get dropAreas() { return this._dropAreas.slice(); }

    dropAreaContaining(draggable: IDraggableBehavior) {
        // console.log("dropAreaContaining", draggable.id, this.dropAreas.find(o => o.content.indexOf(draggable) >= 0)?.id);
        return this.dropAreas.find(o => o.content.indexOf(draggable) >= 0);
    }

    dropAreaById(id: string) { return this.dropAreas.find(o => o.id == id)};

    removeFromDropArea(bh: IDraggableBehavior, dispatchPop?: boolean) {
        const da = this._dropAreas.find(o => o.content.indexOf(bh) >= 0);
        // console.log("remove from", da?.id);
        if (da) {
            const popped = da.popContent(bh, dispatchPop);
            // console.log("popped", popped, da.content, da.id, this.dropAreaContaining(bh));
        }
    }

    /**
     * Constructor constructing constructions.
     * Also initializing the DragDropManger.
     */
    constructor(parent: Container){
        super(parent);
    }
    /**
     * Adds a DraggableBehavior to be managed by the DragDropManager.
     * @param draggable  The DraggableBehavior that should be managed by the DragDropManager.
     */
    addDraggable(draggable: IDraggableBehavior) {
        if (!draggable) {
            console.warn("No draggable");
            return;
        }
        draggable.manager = this;
        this.draggableComponents.push(draggable);
        // Adds listeners to the draggable components signals
        draggable.dragStarted.add(args => this.onDragStart(args.e, args.draggable));
        draggable.dragMoved.add(args => this.onDragMoved(args.draggable));
        draggable.dragEnded.add(args => this.onDragEnd(args.e, args.draggable));
    }
    /**
     * Adds a DropAreaBehavior to the mercy of the DragDropManager
     * @param dropArea  The drop area that should be managed by the DragDropManager
     */
    addDropArea(dropArea: IDropAreaBehavior) {
        if (!dropArea) {
            console.warn("No dropArea");
            return;
        }
        dropArea.manager = this;
        this._dropAreas.push(dropArea);
        //Adds listeners to the drop areas signals
        dropArea.onPop.add(args => {
            this.onDropAreaPop(args.draggables);
            this._contentUpdated.dispatch({ manager: this, dropArea: args.dropArea });
        });
        dropArea.onDrop.add(caller => {
            this._contentUpdated.dispatch({ manager: this, dropArea: caller });
        });
    }
    /**
     * Handles drag start signals from DraggableBehavior.
     * @param caller  The DraggableBehavior invoking this event.
     * @param d  The PIXI.InteractionData that came with the event.
     */
    private onDragStart(d: FederatedPointerEvent, caller: IDraggableBehavior) {
        // console.log("onDragStart", caller);
        // this._dropAreas.forEach(o => o.onItemDragStart(caller));

        if (this.hoverEffect == "GHOST") {
            //Creates a ghost image from the dragged object.
            const bounds = caller.parent.getLocalBounds();
            this._ghostSprite = new SimpleBitmap(SceneGraph.snapShotWithRenderer(null, caller.parent));
            // this._ghostSprite.parent = undefined;
            this._ghostSprite.pivot = new Point((bounds.width) * 0.5, (bounds.height) * 0.5);
            this._ghostSprite.alpha = 0.5;
        }
    }
    /**
     * Handles drag moved signals from DraggableBehavior.
     * @param caller  The DraggableBehavior invoking this event.
     * @param d  The PIXI.InteractionData that came with the event.
     */
    private onDragMoved(caller: IDraggableBehavior) { // FederatedPointerEvent
        const closestDropArea = this.getClosestDropArea(caller);
        if (closestDropArea) {
            caller.overDropArea = closestDropArea;
            closestDropArea.currentDragOver = caller;
        } else if (caller.overDropArea) {
            caller.overDropArea.currentDragOver = undefined;
            caller.overDropArea = undefined;
        }

        if (this.hoverEffect == "GHOST") {
            //If there is any drop areas nearby we will display the ghost image over the drop area.
            if (closestDropArea) { //&& closestDropArea.isWithinDropRadius(caller)) {
                if (this._ghostSprite) {
                    closestDropArea.parent.addChild(this._ghostSprite);
                    caller.parent.alpha = 0.85;
                }
            } else if (this._ghostSprite?.parent) {
                this._ghostSprite.parent.removeChild(this._ghostSprite);
                caller.parent.alpha = 1;
            }
        } else {

        }
    }
    /**
     * Handles drag end signals from DraggableBehavior.
     * @param caller  The DraggableBehavior invoking this event.
     * @param d  The PIXI.InteractionData that came with the event.
     */
    private onDragEnd(d: FederatedPointerEvent, caller: IDraggableBehavior) {
        if (this.hoverEffect == "GHOST") {
            //Remove the ghost image
            caller.parent.alpha = 1;
            if (this._ghostSprite) {
                this._ghostSprite.dispose();
                this._ghostSprite = undefined;
            }
        }

        const onFailedToDrop =() => {
            this.failedToDropDraggable.dispatch(caller);
            if (true) {
                // TODO: This should be attached functionality instead of base functionality.
                // Moves the draggable back to its origin
                caller.resetPosition();
            }
        }

        const closestDropArea = this.getClosestDropArea(caller);
        // console.log("closestDropArea!", closestDropArea?.areaCovered(caller, { debug: false }));

        if (closestDropArea != null) {
            closestDropArea.dropContent(caller).then(() => {
                }).catch((err) => {
                    //Handles fail cases
                    console.log("Failed drop on dropArea", caller.isReplaced, this.replaceAlternatives, err);
                    onFailedToDrop();
                    if (!this.replaceAlternatives || !caller.isReplaced) {
                        //caller.resetPosition();
                    } else {
                        // Removes the draggable and adds a poof effect
                        const cloud = new CloudEffect();
                        this.parent.addChild(cloud);
                        cloud.position = Trigonometry.globalToLocal(this.parent, Trigonometry.localToGlobal(caller.parent));
                        if (this.canRemoveDropped && caller.parent.parent) caller.parent.parent.removeChild(caller.parent);
                    }
                }).finally(() => {
                    // console.log("finally drop");
                    // Handles success cases
                    // Replaces, locks and triggers events
                    if (this._dropAreas == null) return;
                    if (this.replaceAlternatives) caller.replace();
                    if (this.lockOnDrop) caller.parent.interactive = false;
                    if (this.isFilled) this._filled.dispatch(this);
                });
        } else {
            // console.log("No dropArea found");
            onFailedToDrop();
        }
        if (!this.isFilled) this._notFilled.dispatch(this);
    }
    /**
     * Gets the closest DropAreaBehavior to the target.
     * @param target  The object we want a DropAreaBehavior close to.
     * @returns {DropAreaBehavior}  The DropAreaBehavior close to our target.
     */
    getClosestDropArea(target: IDraggableBehavior, requireOverlap: boolean = true): IDropAreaBehavior | null {
        // console.log("aaa", target);
        if (requireOverlap == false) throw new Error("Not implemented: requireOverlap");
        const overlaps = this._dropAreas
            .map(o => ({ ...o.areaCovered(target), dropArea: o }))
            .filter(o => !!o.dropArea && o.fractDragItem > 0);
        const greatestOverlap = overlaps
            .sort((a, b) => b.fractDragItem - a.fractDragItem)[0];
        // if (greatestOverlap) console.log("ovr", greatestOverlap.dropArea.id, overlaps);
        // TODO: get closest when requireOverlap == false, not null
        return greatestOverlap ? greatestOverlap.dropArea : null;

        // let closestDropAreaComponentIndex = -1;
        // let closestDropAreaComponentDistance = Infinity;

        // for (let i = 0; i < this.dropAreas.length; i++) {
        //     //Todo: do we need a rect check? circle check does work fine for now. 
        //     const currentRectDistance = Trigonometry.distance(Trigonometry.localToGlobal(this.dropAreas[i].parent), Trigonometry.localToGlobal(target.parent));
        //     if (closestDropAreaComponentDistance > currentRectDistance) {
        //         closestDropAreaComponentIndex = i;
        //         closestDropAreaComponentDistance = currentRectDistance;
        //     }
        // }
        // if (closestDropAreaComponentIndex == -1)
        //     return null;
        // return this.dropAreas[closestDropAreaComponentIndex];
    }

    /**
     * Handles the pop event(elements removed) of the DropAreaBehavior.
     * @param caller  The DropAreaBehavior invoking the pop event
     * @param poppedItems  Array of elements removed.
     */
    private onDropAreaPop(poppedItems: IDraggableBehavior[]) {
        // console.log("POP", poppedItems);
        // Handles all of the elements removed from a drop area
        poppedItems.forEach((element, i) => {
            if (element.isDragged)
                return;
            if (!this.replaceAlternatives || !element.isReplaced) {
                element.resetPosition();
            } else {
                const parent = element.parent.parent || element.parent;
                parent.addChild(element.parent);
                Tweener.addTween(element.parent.position, { x: element.parent.x + element.parent.width, time: 1,
                    onComplete: () => {
                        const cloud = new CloudEffect();
                        this.parent.addChild(cloud);
                        cloud.position = Trigonometry.globalToLocal(this.parent, Trigonometry.localToGlobal(element.parent));
                        parent.removeChild(element.parent);
                    }
                });
            }
        });
    }
    /**
     * Checks if all of the drop areas has content.
     * @returns {boolean} True if all drop areas has content otherwise false
     */
    get isFilled(): boolean {
        if (this._dropAreas == null)
            return false;
        for (let i = 0; i < this._dropAreas.length; i++) {
            // console.log("dropAreas", this.dropAreas[i].content);
            if (this._dropAreas[i].content.length == 0) {
                return false;
            }
        }
        return true;
    }
    /**
     * Compares all of the drop areas values by using the comparison function
     * @param comparisonFn The function used to compare the content of the drop areas.
     * @returns {boolean} True if all of the comparisonFunctions return true.
     */
    compareAnswer(comparisonFn: (value: IDropAreaBehavior, index: number, array: IDropAreaBehavior[]) => boolean): boolean {
        const foundIncorrect = this._dropAreas.some((value, index, array) => comparisonFn(value, index, array) == false);
        return foundIncorrect == false;
    }

    getContents() {
        return this._dropAreas.map(area => ({ area: area, content: area.content }));
    }

    clearAll() {
        // console.log("DDM clearAll");
        this._dropAreas.forEach(o => o.dispose());
        this._dropAreas = [];

        this.draggableComponents.forEach(o => o.dispose());
        this.draggableComponents = [];
    }
    /**
     * Disposes of the DragDropManager
     */
    dispose() {
        this._filled.dispose(); //.removeAll();
        // this.filled = null;
        this._contentUpdated.dispose(); //removeAll();
        // this.contentUpdated = null;
        this.failedToDropDraggable.removeAll();
        // this.failedToDropDraggable = null;
        // this.draggableComponents = null;
        // this.dropAreas = null;
        // this._ghostSprite = null;
    }
}