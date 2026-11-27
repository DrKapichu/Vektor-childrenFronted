import { ObservablePoint, Point, Text, TextStyle, TextStyleOptions } from "pixi.js";
import { ContainerBase } from "../ContainerBase";


export class SimpleText extends ContainerBase {
    private textX: Text;
    constructor(text: string, font?: TextStyle | Partial<TextStyleOptions>, private useUpperCase: boolean = false, maxWidth: number = 600) {
        // if (text && text.indexOf("#") == 0) { text = SR.get(text.substr(1)); }
        super();
        // super(text, font, useUpperCase, maxWidth);
        if (font == null) {
            font = new TextStyle({ fontFamily: "Arial", fontSize: "18px", fill: "red" });
        }
        font.stroke = "transparent"; // TODO: this is needed to not crop accented characters

        // font.strokeThickness = 5;
        font.wordWrap = true;
        font.wordWrapWidth = maxWidth;
        //this.resolution = PixelMagic.App.instance.rendererManager.stageScale;
        //this.width;
        this.textX = new Text({ text: "", style: font });
        this.addChild(this.textX);
        this.text = text;
    }

    private _text: string = "";
    get text() { return this._text; }
    set text(value: string) {
        this._text = value;
        this.textX.text = this.useUpperCase ? value.toUpperCase() : value;
    }

    get anchor() { return this.textX.anchor; }
    set anchor(val: Point | ObservablePoint) { this.textX.anchor = val; } // console.log("text anchor", val);
}
