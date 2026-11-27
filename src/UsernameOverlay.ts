import { Bounds, getGlobalBounds, Graphics } from "pixi.js";
import { ContainerBase } from "./lib/graphics/ContainerBase";
import { SimpleText } from "./lib/graphics/ui/SimpleText";
import { App } from "./App";
import { DoLater } from "./lib/DoLater";

export class UsernameOverlay extends ContainerBase {
    private textField: SimpleText;
    private bg: Graphics;
    constructor(username: string) {
        super();

        this.bg = new Graphics();
        this.addChild(this.bg);
        
        this.textField = new SimpleText(username, { fontFamily: "Oswald Light", fontSize: "22px", fill: "white" });
        // this.textField.alpha = 0.3;
        this.addChild(this.textField);
    }

    set username(value: string) {
        this.textField.text = value;
        DoLater.delay(1).then(() => this.updateLayout());
    }

    updateLayout() {
        const bounds = getGlobalBounds(this.textField, false, new Bounds());
        const margin = 5;

        if (false) {
            this.x = 0 + margin;
            this.y = -margin + App.instance.rendererManager.stageHeight - bounds.height;
        } else {
            this.x = margin; //App.instance.rendererManager.stageWidth - bounds.width - margin * 0;
            this.y = margin;
        }

        this.bg.clear();
        this.bg.fill({ color: "black", alpha: 0.3 })
            .rect(-margin, 0, this.textField.width + margin * 2, this.textField.height + margin * 2)
            .fill();

        console.log("asd", App.instance.rendererManager.stageHeight, bounds.height, this.y, getGlobalBounds(this, false, new Bounds()));
    }
}