import { FederatedPointerEvent, Container } from "pixi.js";
import { Signal } from "../../Signal";
import { BehaviorBase } from "./BehaviorBase";


export class ClickableBehavior extends BehaviorBase {
    private isMouseDownOnButton = false;
    private isMouseOver = false;
    enabled: boolean = true;
    clicked = new Signal();
    touchDown = new Signal();
    touchUp = new Signal();
    touchOver = new Signal();
    touchOut = new Signal();

    // So we can remove them when disposing
    private mouseDownListener: (d: FederatedPointerEvent) => void;
    private clickListener: (d: FederatedPointerEvent) => void;
    private mouseOverListener: (d: FederatedPointerEvent) => void;
    private mouseUpListener: (d: FederatedPointerEvent) => void;
    private mouseOutListener: (d: FederatedPointerEvent) => void;

    constructor(parent: Container, private target: Container) {
        super(parent);
        this.enabled = true;

        this.mouseDownListener = d => this.onMouseDown(d);
        this.clickListener = d => this.onClick(d);
        this.mouseOverListener = d => this.onMouseOver(d);
        this.mouseUpListener = d => this.onMouseUp(d);
        this.mouseOutListener = d => this.onMouseOut(d);

        this.target.interactive = true;
        this.target.on('mousedown', this.mouseDownListener);
        this.target.on('touchstart', this.mouseDownListener);
        this.target.on('mouseup', this.clickListener);
        this.target.on('touchend', this.clickListener);
        this.target.on('mouseover', this.mouseOverListener);
        this.target.on('mouseout', this.mouseOutListener);
        this.target.on('mouseupoutside', this.mouseOutListener);
        this.target.on('touchendoutside', this.mouseOutListener);

        // this.target.on('mousedown', d => this.onMouseDown(d));
        // this.target.on('touchstart', d => this.onMouseDown(d));
        // this.target.on('mouseup', d => this.onClick(d));
        // this.target.on('touchend', d => this.onClick(d));
        // this.target.on('mouseover', d => this.onMouseOver(d));
        // this.target.on('mouseout', d => this.onMouseOut(d));
        // this.target.on('mouseupoutside', d => this.onMouseUp(d));
        // this.target.on('touchendoutside', d => this.onMouseUp(d));
    }
    onMouseDown(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        this.isMouseDownOnButton = true;
        this.touchDown.dispatch(this, d);
    }
    onMouseUp(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        this.isMouseDownOnButton = false;
        this.touchUp.dispatch(this, d);
    }
    onMouseOver(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        this.isMouseOver = true;
        this.touchOver.dispatch(this, d);
    }
    onMouseOut(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        this.isMouseOver = false;
        this.isMouseDownOnButton = false;
        this.touchOut.dispatch(this, d);
    }
    onClick(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        if (this.isMouseDownOnButton) {
            this.isMouseDownOnButton = false;
            this.clicked.dispatch(this, d);
        }
    }
    dispose() {
        //this.clicked = null;
        this.target.removeListener('mousedown', this.mouseDownListener);
        this.target.removeListener('touchstart', this.mouseDownListener);
        this.target.removeListener('mouseup', this.clickListener);
        this.target.removeListener('touchend', this.clickListener);
        this.target.removeListener('mouseover', this.mouseOverListener);
        this.target.removeListener('mouseout', this.mouseOutListener);
        this.target.removeListener('mouseupoutside', this.mouseUpListener);
        this.target.removeListener('touchendoutside', this.mouseUpListener);
    }
}
