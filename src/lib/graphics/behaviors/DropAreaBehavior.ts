import { Bounds, Container, GetFastGlobalBoundsMixin } from "pixi.js";
import { RectangleUtils, Trigonometry } from "../../../utilsPixi";
import { Tweener } from "../../Tweener";
import { BehaviorBase } from "./BehaviorBase";
import { IDraggableBehavior } from "./DraggableBehavior";
import { SignalX1, SignalX1Public } from "../../../logiclib/signals";
import { IBehavior } from "./IBehavior";
import { SceneGraph } from "../SceneGraph";

export type OnPopArgs = { draggables: IDraggableBehavior[], dropArea: IDropAreaBehavior };

export type DragOverEvent = "enter" | "leave";
export type OnDragOverArgs = { type: DragOverEvent, draggable: IDraggableBehavior };

export interface IDropAreaBehavior extends IBehavior {
    content: IDraggableBehavior[];
    id?: string;
    popContent(bh: IDraggableBehavior, dispatchPop?: boolean): IDraggableBehavior[];
    dropContent(bh: IDraggableBehavior): Promise<void>;
    // onItemDragStart(item: IDraggableBehavior): void;
    areaCovered(item: IDraggableBehavior, options?: { debug: boolean }): { fractDropArea: number, fractDragItem: number };
    set currentDragOver(value: IDraggableBehavior | null | undefined);
    get currentDragOver(): IDraggableBehavior | null | undefined;
    get onPop(): SignalX1Public<OnPopArgs>;
    get onDrop(): SignalX1Public<DropAreaBehavior>;
}

export class DropAreaBehavior extends BehaviorBase implements IDropAreaBehavior {
    contentValidation?: (caller: IDropAreaBehavior, object: IDraggableBehavior) => boolean;
    content: IDraggableBehavior[] = [];
    //canHoldMultipleItems: boolean = false;
    maxNumItems?: number;

    private _onDrop = new SignalX1<DropAreaBehavior>();
    get onDrop() { return this._onDrop.consumer; }
    
    private _onPop = new SignalX1<OnPopArgs>();
    get onPop() { return this._onPop.consumer; }

    private _onDragOverChange = new SignalX1<OnDragOverArgs>();
    get onDragOverChange() { return this._onDragOverChange.consumer; }

    id?: string;

    constructor(parent: Container, public dropRadius = 45) {
        super(parent);
    }

    // onItemDragStart(item: IDraggableBehavior) {
    // }

    private _currentDragOver?: IDraggableBehavior;
    set currentDragOver(value: IDraggableBehavior | null | undefined) { 
        if (!value && this._currentDragOver) {
            this._onDragOverChange.dispatch({ type: "leave", draggable: this._currentDragOver });
        }
        this._currentDragOver = value || undefined;
        if (value) {
            this._onDragOverChange.dispatch({ type: "enter", draggable: value });
        }
     }
    get currentDragOver() { return this._currentDragOver; }

    static getIntersectionInfo(bounds1: Bounds, bounds2: Bounds, options?: { debug: boolean }) { //item1: GetFastGlobalBoundsMixin, item2: GetFastGlobalBoundsMixin, options?: { debug: boolean }) {
        if (options?.debug) {
            const toString = (container: Container) => `s=${SceneGraph.positionToString(container.scale)} p=${SceneGraph.positionToString(container.position)} (${SceneGraph.nodeIdentifierInfo(container)})`;
            // if (item1 instanceof Container)
            //     console.log("item1", SceneGraph.debugTree(item1, toString, true), item1.getFastGlobalBounds().rectangle);
            // if (item2 instanceof Container)
            //     console.log("item2", SceneGraph.debugTree(item2, toString, true), item2.getFastGlobalBounds().rectangle);
            // console.log("aaaQ", item1, item2);
        }
        // const bounds1 = item1.getFastGlobalBounds();
        // const bounds2 = item2.getFastGlobalBounds();
        const area1 = bounds1.rectangle;
        const area2 = bounds2.rectangle;
        const inter = RectangleUtils.intersect(area1, area2);
        const area = inter ? RectangleUtils.area(inter) : 0;
        return {
            intersection: inter,
            area: area,
            fractArea1: area / RectangleUtils.area(area2),
            fractArea2: area / RectangleUtils.area(area1),
        };
    }

    areaCovered(item: IDraggableBehavior, options?: { debug: boolean }) {
        if (options?.debug) {
            console.log("gpos", item.parent.getGlobalPosition(), this.parent.getGlobalPosition());
            console.log("gpos", item.parent.getBounds(false), this.parent.getBounds(false));
        }
        const { fractArea1, fractArea2 } = DropAreaBehavior.getIntersectionInfo(item.parent.getBounds(), this.parent.getBounds(), options);
        return { fractDropArea: fractArea1, fractDragItem: fractArea2 };
    }

    async dropContent(addedContent: IDraggableBehavior) {
        return new Promise<void>((res, rej) => {
            // console.log("dropContent", this.content, this.maxNumItems);
            if (addedContent == null || (this.contentValidation && !this.contentValidation(this, addedContent))) {
                // console.log("nope on validation", addedContent, this.contentValidation);
                rej(null);
            } else {
                //console.log("add drop item", this.content.length, this.maxNumItems);
                if (this.maxNumItems != null && this.content.length >= this.maxNumItems) {
                    this.popContent();
                }
                this.addContent(addedContent, res);
            }
        });
    }

    private addContent(addedContent: IDraggableBehavior, res: () => void) {
        this.content.push(addedContent);
        addedContent.dragStarted.add(() => { 
            this.popContent();
        }, this);
        const globalPosition = Trigonometry.localToGlobal(this.parent);
        const contentTargetPosition = Trigonometry.globalToLocal(addedContent.parent.parent || addedContent.parent, globalPosition);
        // console.log("contentTargetPosition", contentTargetPosition);
        Tweener.addTween(addedContent.parent.position, {
            x: contentTargetPosition.x,
            y: contentTargetPosition.y,
            time: 0.1,
            transition: "easeInOutExpo",
            onComplete: () => {
                if (this._onDrop != null) this._onDrop.dispatch(this);
                res();
            }
        });
    }

    popContent(removedContent?: IDraggableBehavior, dispatchPop = true) {
        // console.log("popContent", removedContent);
        const removedItems: IDraggableBehavior[] = [];
        if (removedContent == null) { // empty completely!
            // console.log("content", this.content);
            while (this.content.length > 0) {
                const removedItem = this.content.pop();
                if (removedItem) {
                    removedItem.dragStarted.removeByTarget(this);
                    removedItems.push(removedItem);
                }
            }
        } else {
            removedContent.dragStarted.removeByTarget(this);
            this.content.splice(this.content.indexOf(removedContent), 1)[0];
            removedItems.push(removedContent);
        }
        if (dispatchPop) this._onPop.dispatch({ draggables: removedItems, dropArea: this });
        return removedItems;
    }

    dispose() {
        super.dispose();
    }
}
