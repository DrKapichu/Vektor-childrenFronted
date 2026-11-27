import { Container, Point } from "pixi.js";
import { VList } from "../lib/graphics/ui/VList";
import { DoLater } from "../lib/DoLater";
import { AssetDef, AssetLoader } from "../lib/AssetLoader";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { Overlay } from "../lib/graphics/ui/Overlay";
import { Sprite9 } from "../lib/graphics/ui/Sprite9";
import { App } from "../App";
import { ThemeManager } from "../ThemeManager";

export abstract class DialogBase extends ContainerBase {
    dialogContainer: Container;
    overlay: Overlay;
    content: VList;
    background?: Sprite9;
    assetsToLoad: AssetDef[] = [];

    fixedHeight?: number;
    fixedWidth?: number

    constructor(private delay = 0, private backgroundAlpha = 0.4, private removePreviousDialog = true, private dialogSound = "dialogue_popup", toPreload?: AssetDef[]) {
        super();
        this.overlay = new Overlay(this.backgroundAlpha);
        this.addChild(this.overlay);

        this.dialogContainer = new Container();
        this.addChild(this.dialogContainer);

        this.content = new VList();
        this.content.gap = 1 * ThemeManager.theme.dialogConfig.buffer; //Settings
        this.dialogContainer.addChild(this.content);

        if (toPreload) {
            this.assetsToLoad = toPreload;
        }
        new DoLater(this, this.preload, 0);
    }

    preload() {
        // console.log("dlg assets", this.assetsToLoad);
        AssetLoader.preload(this.assetsToLoad).then(() => new DoLater(this, this.loadComplete, 0));
    }

    protected loadComplete() {
        this.addContent();
        this.addBackground();

        // if (this.removePreviousDialog) { // remove earlier dialogs
        //     if (DialogBase.currentDialog) DialogBase.currentDialog.hide();
        // }
        // DialogBase.currentDialog=this;

        if (this.delay > 0) {
            this.content.visible = false;
            if (this.background) this.background.visible = false;
            //this.overlay.hide();
            new DoLater(this, this.show, this.delay); // TODO: remove preLoad time from delay
        } else {
            this.show();
        }
    }

    protected abstract addContent(): void;

    addBackground() {
        const buffer = 3 * ThemeManager.theme.dialogConfig.buffer; //Settings
        if (this.background) { this.background.dispose(); }

        const contentBounds = this.getContentArea();

        const scale = ThemeManager.theme.dialogConfig.backgroundScale;
        this.background = new Sprite9(
            ThemeManager.theme.dialogConfig.backgroundName, // DialogBase.defaultBackgroundName,
            new Point((contentBounds.width + buffer * 2) * scale, //DialogBase.defaultBackgroundScale, 
                    (contentBounds.height + buffer * 2 + 6) * scale), //DialogBase.defaultBackgroundScale),
            ThemeManager.theme.dialogConfig.backgroundScale9Rect
        );
        this.background.scale.x = 1 / scale;
        this.background.scale.y = 1 / scale;
        this.dialogContainer.addChildAt(this.background, 0);

        this.content.position = { x: buffer, y: buffer };

        const containerBounds = this.dialogContainer.getLocalBounds();
        const appSize = { width: App.instance.rendererManager.stageWidth, height: App.instance.rendererManager.stageHeight };
        this.dialogContainer.position.x = Math.round(appSize.width * 0.5 - containerBounds.width * 0.5);
        this.dialogContainer.position.y = Math.round(appSize.height * 0.5 - containerBounds.height * 0.5);
    }

    getContentArea() {
        const bounds = this.content.getLocalBounds();
        // console.log("bounds", bounds);
        if (this.fixedWidth) bounds.width = this.fixedWidth;
        if (this.fixedHeight) bounds.height = this.fixedHeight;
        // console.log("bounds2", bounds, this.fixedWidth, this.fixedHeight);
        return bounds;
    }

    show() {
        if (this.isDisposed) { return; }
        this.content.visible = true;
        if (this.background) this.background.visible = true;
        this.overlay.show();

        const contentYtarget: number = (this.dialogContainer.position.y);
        // this.dialogContainer.position.y = this.dialogContainer.position.y - Settings.appHeight;
        // Tweener.addTween(this.dialogContainer.position, { time: Settings.transitionDuration, onComplete: () => this.showComplete(), y: contentYtarget });
        this.dialogContainer.position.y = contentYtarget;
        this.showComplete();
        // SoundManager.instance.playEffect(this.dialogSound);
    }

    showComplete() { }

    hide() {
        //if (DialogBase.currentDialog == this) {
        //     DialogBase.currentDialog = null;
        //}
        //Tweener.addTween(this, { time: Settings.transitionDuration * 0.5, alpha: 0, onComplete: () => this.hideComplete() });
        new DoLater(this, () => this.hideComplete(), 0.05);
    }

    hideComplete() {
        if (this.isDisposed == false) {
            //this.visible = false;
            this.dispose();
        }
    }

    dispose() {
        // this.background = null;
        // this.dialogContainer = null;
        // this.overlay = null;
        super.dispose();
    }
}
