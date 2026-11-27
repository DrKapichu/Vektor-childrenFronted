import { Graphics, Rectangle } from "pixi.js";
import { ContainerBase } from "../ContainerBase";
import { App } from "../../../App";

export class Overlay extends ContainerBase {
    private backgroundAlpha;
    private overlay;
    constructor(backgroundAlpha: number = 0.7) {
        super();
        this.backgroundAlpha = backgroundAlpha;
        this.overlay = new Graphics();
        this.overlay.fill({ color: "#000000", alpha: 1 });
        const appSize = { width: App.instance.rendererManager.stageWidth, height: App.instance.rendererManager.stageHeight };
        this.overlay.rect(0, 0, appSize.width, appSize.height);
        this.overlay.fill();
        this.overlay.alpha = backgroundAlpha;

        this.overlay.interactive = true;
        this.overlay.hitArea = new Rectangle(0, 0, 4000, 4000);
        this.addChild(this.overlay);
        this.overlay.on('mousedown', e => e.stopPropagation());
        this.overlay.on('touchstart', e => e.stopPropagation());
        this.overlay.on('mousemove', e => e.stopPropagation());
        this.overlay.on('touchmove', e => e.stopPropagation());
        this.overlay.on('mouseup', e => e.stopPropagation());
        this.overlay.on('touchend', e => e.stopPropagation());
        this.overlay.on('mouseover', e => e.stopPropagation());
        this.overlay.on('mouseout', e => e.stopPropagation());
        this.overlay.on('mouseupoutside', e => e.stopPropagation());
        this.overlay.on('touchendoutside', e => e.stopPropagation());
    }
    hide() {  this.overlay.alpha = 0; }
    show() { this.overlay.alpha = this.backgroundAlpha; }
}
