import { FederatedPointerEvent, Point, Texture } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { Tweener } from "../../lib/Tweener";
import { DoLater } from "../../lib/DoLater";
import { SignalX1 } from "../../logiclib/signals";

export class DraggableNPalsBar extends ContainerBase {

    private _dragFinished = new SignalX1<DraggableNPalsBar>();
    get dragFinished() { return this._dragFinished.consumer; }

    private _dragBegun = new SignalX1<DraggableNPalsBar>();
    get dragBegun() { return this._dragBegun.consumer; }

    // public originX = new Point();
    private isDragged = false;

    private dragComponent: DraggableBehavior;
    private bmp: SimpleBitmap;

    constructor(public value: number, private defaultTexture: Texture, private highlightedTexture: Texture) {
        super();
        this.bmp = new SimpleBitmap(defaultTexture);
        this.addChild(this.bmp);

        this.position = new Point(0, 0);

        this.setOrigin(this.position);

        this.centerContent();

        this.dragComponent = new DraggableBehavior(this, this);
        this.dragComponent.dragStarted.add(args => this.onHandleDown(args.e), this);
        this.dragComponent.dragEnded.add(args => this.onHandleUp(args.e), this);
    }

    public set locked(value: boolean) { this.interactive = !value; }

    public setOrigin(origin: Point) { this.origin = origin.clone(); }

    public resetPosition(delay = 0, onComplete?: () => void) {
        if (this.isDragged) return;
        Tweener.addTween(this.position, {x: this.origin.x, y: this.origin.y, time: 0.5, transition: "easeInOutExpo", delay: delay, onComplete: onComplete});
        Tweener.addTween(this,{rotation: 0, time: 0.5, transition: "easeInOutExpo", delay: delay});
    }

    public vibrate(delay = 0, onComplete? :() => void) {
        const magnitude = 0.05;
        const time = 0.05;
        const vibrations = 8;

        for(let i = 0; i < vibrations; i++) {
            Tweener.addTween(this, { rotation: i % 2 == 0 ? magnitude : -magnitude, time: time, transition: "easeOutElastic", delay: delay + time * i});
        }
        Tweener.addTween(this, {rotation: 0, time: time, transition: "easeOutExpo", delay: delay + time * vibrations, onComplete: onComplete});

        new DoLater(this,this.delayedErrorSound, delay);
    }

    public stopTweens(){
        this.rotation = 0;
        Tweener.removeTweens(this.position);
        Tweener.removeTweens(this);
    }

    private delayedErrorSound() {
        //PopCode.instance.playSound("memory_wrong");//TODO: sound
    }

    public onHandleDown(e: FederatedPointerEvent) {
        if (!this.isDragged) {
            this.isDragged = true;
            this.bmp.texture = this.highlightedTexture;
            // this.lastMousePosition = e.data.getLocalPosition(this);
            this._dragBegun.dispatch(this);
        }
    }

    public onHandleUp(e: FederatedPointerEvent) {
        this.isDragged = false;
        this.bmp.texture = this.defaultTexture;
        this._dragFinished.dispatch(this);
    }

    public centerContent() {
        this.pivot.x = this.getLocalBounds().width * 0.5;
        this.pivot.y = this.getLocalBounds().height * 0.5;
    }

    public dispose() {
        DoLater.clearCallsToFunction(this, this.resetPosition);
        DoLater.clearCallsToFunction(this, this.delayedErrorSound);

        if (this.highlightedTexture) {
            this.highlightedTexture.destroy(true);
            // this.highlightedTexture = null;
        }

        if(this.defaultTexture) {
            this.defaultTexture.destroy(true);
            // this.defaultTexture = null;
        }

        if(this.isDragged) {
            this.isDragged = false;
        }
        //this.dragComponent.dispose();
        //this.dragComponent = null;

        this._dragBegun.dispose();
        // this.dragBegun = null;

        this._dragFinished.dispose();
        // this.dragFinished = null;

        this.bmp.dispose();
        //this.texture=null;
        super.dispose();
    }
}
