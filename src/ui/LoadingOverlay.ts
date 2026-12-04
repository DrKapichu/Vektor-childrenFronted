import { Graphics, Text, TextStyle } from "pixi.js";
import { App } from "../App";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { Overlay } from "../lib/graphics/ui/Overlay";

/**
 * Lightweight, zero-asset loading overlay with an animated spinner.
 * Displays immediately on click/scene transitions so users never see an unresponsive black screen.
 */
export class LoadingOverlay extends ContainerBase {
    private spinner: Graphics;
    private labelText?: Text;

    constructor(message?: string, backgroundAlpha: number = 0.75) {
        super();

        this.addChild(new Overlay(backgroundAlpha));

        const stageW = App.instance.rendererManager.stageWidth;
        const stageH = App.instance.rendererManager.stageHeight;

        this.spinner = new Graphics();
        this.spinner.arc(0, 0, 28, 0, Math.PI * 1.4);
        this.spinner.stroke({ width: 6, color: 0xffffff, cap: "round" });
        this.spinner.position.set(stageW * 0.5, stageH * 0.5 - (message ? 16 : 0));
        this.addChild(this.spinner);

        if (message) {
            this.labelText = new Text({
                text: message,
                style: new TextStyle({
                    fontFamily: "OswaldRegular, sans-serif",
                    fontSize: 22,
                    fill: 0xffffff,
                    align: "center"
                })
            });
            this.labelText.anchor.set(0.5, 0);
            this.labelText.position.set(stageW * 0.5, stageH * 0.5 + 28);
            this.addChild(this.labelText);
        }
    }

    setMessage(message: string) {
        if (this.labelText) {
            this.labelText.text = message;
        }
    }

    update(deltaMS: number) {
        if (!this.isDisposed) {
            this.spinner.rotation += (deltaMS / 1000) * Math.PI * 2.2;
        }
    }
}
