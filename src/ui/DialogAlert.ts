import { TextStyle } from "pixi.js";
import { AssetLoader } from "../lib/AssetLoader";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { DialogBase } from "./DialogBase";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { App } from "../App";

export interface IDialogAlertSettings {
    title?: string;
    text: string;
    buttonText?: string;
    closeCallback?: () => void;
    removePreviousDialog?: boolean;
}

export class DialogAlert extends DialogBase {
    public closeButton?: BitmapButton;

    constructor(private settings: IDialogAlertSettings) {
        super(0, 0.4, settings.removePreviousDialog);

        this.settings.title = this.settings.title || "Error";
        this.settings.buttonText = this.settings.buttonText || "OK";
    }
    // public preload() { super.preload(); }
    protected addContent() {
        if (this.isDisposed) { return; }

        if (this.assetsToLoad.some(o => AssetLoader.getAsset(typeof o === "string" ? o : o.id) === null)) {
            console.log("not found asset(s)", this.assetsToLoad);
            alert(this.settings.text);
            return;
        }

        this.content.align = "CENTER";
        const appSize = { width: App.instance.rendererManager.stageWidth };
        const maxWidth = Math.min(appSize.width * 0.7, 600);

        this.content.autoUpdate = false;
        if (this.settings.title && this.settings.title != "N/A") {
            const style = new TextStyle({ fontFamily: "Oswald Regular", fontSize: "18px", fill: "black" }); // Styles.font_ui_title
            const title = new SimpleText(this.settings.title, style, true, maxWidth);
            this.content.addChild(title);
        }
        if (this.settings.text) {
            const style = new TextStyle({ fontFamily: "Oswald Light", fontSize: "18px", fill: "black" });
            const description = new SimpleText(this.settings.text, style, false, maxWidth);
            this.content.addChild(description);
        }
        if (this.settings.buttonText != "NOBUTTON") {
            this.closeButton = new BitmapButton(AssetLoader.getAssetOrThrow("magicalButtonBg1.psd").data);
            this.closeButton.clicked.add(() => this.onClose(), this);
            this.content.addChild(this.closeButton);
        }
        this.content.autoUpdate = true;
        this.content.updateLayout();
    }

    private onClose() {
        if (this.settings.closeCallback) {
            this.settings.closeCallback();
        }
        this.hide();
    }
    dispose() {
        super.dispose();
        // this.settings = null;
    }
}
