import { Texture, FederatedPointerEvent, Container } from "pixi.js";
import { SimpleBitmap } from "../SimpleBitmap";
import { Signal } from "../../Signal";
import { Tweener } from "../../Tweener";
import { AssetLoader } from "../../AssetLoader";


export class BitmapButton extends SimpleBitmap {
    id: string = "";
    // clickSounds: string[] = [];
    clicked = new Signal();
    protected standardTexture: Texture;
    protected overTexture?: Texture;
    protected downTexture?: Texture;
    protected disabledTexture?: Texture;

    isMouseDownOnButton: boolean = false;
    isMouseOver: boolean = false;

    protected clickFadeSprite?: Container;
    constructor(standardTexture: Texture | string, overTexture?: Texture | string, downTexture?: Texture | string, disabledTexture?: Texture | string,
        private disableAfterClick = false) {
        super(standardTexture);

        const getTx = (v?: Texture | string) => {
            // console.log("getTx", v);
            if (typeof v === "string") return AssetLoader.getAssetOrThrow(v).data;
            return v;
        }
        this.standardTexture = getTx(standardTexture);
        this.overTexture = getTx(overTexture);
        this.downTexture = getTx(downTexture);
        this.disabledTexture = getTx(disabledTexture);
        
        if (this.downTexture && this.downTexture !== this.standardTexture) {
            this.clickFadeSprite = new SimpleBitmap(this.downTexture);
            this.addChild(this.clickFadeSprite);
            this.clickFadeSprite.visible = false;
        }
        this.init();
    }

    protected init() {
        this.interactive = true;
        this.on("mousedown", e => this.onMouseEvent(e));
        this.on("touchstart", e => this.onMouseEvent(e));

        this.on("mouseup", e => this.onMouseEvent(e));
        this.on("touchend", e => this.onMouseEvent(e));
        // if (!window.isPhonegap)
        this.on('mouseover', e => this.onMouseEvent(e));
        this.on("mouseout", e => this.onMouseEvent(e));
        this.on("mouseupoutside", e => this.onMouseEvent(e));
        this.on("touchendoutside", e => this.onMouseEvent(e));
    }

    private _enabled: boolean = true;
    get enabled() { return this._enabled; }
    set enabled(value: boolean) {
        this._enabled = value;
        // console.log("enabled", value, this.isMouseOver, this.isMouseDownOnButton);
        this.updateGraphics();
    }

    reset() {
        this.isMouseDownOnButton = false;
        this.isMouseOver = false;
        this.updateGraphics();
    }

    set stateImage(value: string) {
        switch (value) {
            case "down":
                if (this.downTexture) this.texture = this.downTexture;
                break;
            case "over":
                if (this.overTexture) this.texture = this.overTexture;
                break;
            default:
                this.texture = this.standardTexture;
        }
    }

    protected onMouseEvent(d: FederatedPointerEvent) {
        // console.log(d.type);
        switch (d.type) {
            case "mousedown":
            case "pointerdown":
            case "touchstart":
                this.isMouseDownOnButton = true;
                break;
            case "mouseup":
            case "pointerup":
            case "touchend":
                if (this.isMouseDownOnButton) {
                    this.onClick(d);
                    return;
                    // this.isMouseDownOnButton = false;
                }
                break;
            case "mouseover":
            case "pointerover":
                this.isMouseOver = true;
                break;
            case "mouseout":
            case "pointerout":
                this.isMouseOver = false;
                this.isMouseDownOnButton = false;
                break;
            }
        // if (!this.enabled) return;
        this.updateGraphics();
    }

    protected onClick(d: FederatedPointerEvent) {
        if (!this.enabled) return;
        if (this.isMouseDownOnButton) {
            this.isMouseDownOnButton = false;
            if (this.clickFadeSprite) {
                this.clickFadeSprite.visible = true;
                Tweener.addTween(this.clickFadeSprite, {
                    alpha: 0.001, time: 0.5, onComplete: () => {
                        if (this.clickFadeSprite) {
                            this.clickFadeSprite.visible = false;
                        }
                    }
                });
            }
            this.updateGraphics();
            if (this.disableAfterClick) {
                this.enabled = false;
            }
            // if (this.clickSounds.length > 0) {
            //     PixelMagic.SoundManager.instance.playEffect(PixelMagic.Misc.randomItem(this.clickSounds), 0.9);
            // }
            this.clicked.dispatch(this);
        }
    }

    protected updateGraphics() {
        this.texture = this.selectBitmap();
    }
    protected selectBitmap() {
        this.alpha = 1;
        if (!this.enabled) {
            if (this.disabledTexture) return this.disabledTexture;
            this.alpha = 0.2;
            return this.standardTexture;
        }
        if (this.isMouseDownOnButton) {
            if (this.downTexture) return this.downTexture;
        }
        if (this.isMouseOver) {
            if (this.overTexture) return this.overTexture;
        }
        return this.standardTexture;
    }

    dispose() {
        this.enabled = false;
        // if (this.standardTexture && this.standardTexture instanceof RenderTexture && this.standardTexture.baseTexture != null) {
        //     this.standardTexture.destroy(true);
        // }
        // this.standardTexture = null;
        // if (this.overTexture && this.overTexture instanceof PIXI.RenderTexture && this.overTexture.baseTexture != null) {
        //     this.overTexture.destroy(true);
        // }
        // this.overTexture = null;
        // if (this.downTexture && this.downTexture instanceof PIXI.RenderTexture && this.downTexture.baseTexture != null) {
        // }
        // this.downTexture = null;
        // if (this.disabledTexture && this.disabledTexture instanceof PIXI.RenderTexture && this.disabledTexture.baseTexture != null) {
        //     this.disabledTexture.destroy(true);
        // }
        // this.disabledTexture = null;
        this.clicked.removeAll();
        this.clicked.dispose();
        // this.clicked = null;
        
        this.interactive = false;
        // this.clickFadeSprite = null;
        if (this.parent) {
            this.parent.removeChild(this);
        }
    }
    centerContent() { }
}
