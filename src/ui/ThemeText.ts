import { Graphics, Point, Rectangle, TextStyle, TextStyleOptions } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { HList } from "../lib/graphics/ui/HList";
import { Sprite9 } from "../lib/graphics/ui/Sprite9";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { SceneGraph } from "../lib/graphics/SceneGraph";
import { Alignment } from "../lib/graphics/ui/HVList";

export type ThemeTextOptions = {
    upperCase?: boolean;
    maxWidth?: number;
}

export class ThemeText extends ContainerBase {
    public content: HList;

    public outsideBuffer = 20;
    public invisibleBuffer = 0;
    public roundness = 4;

    public textColor = 0x333333;
    public textLabel?: SimpleText;
    public fontOffsetY = 0;

    public icon?: SimpleBitmap;
    public iconPosition: Alignment = "MIN";
    public iconGap = 7;

    public fixedWidth?: number;
    public fixedHeight?: number;
    public minWidth = 0;
    public minHeight = 0;

    public background: ContainerBase;
    public backgroundColor = 0xFFFFFF;
    public backgroundAlpha = 1;
    public backgroundBitmap?: string;
    public backgroundRect = new Rectangle(10, 10, 12, 12);

    public bitmapBg?: Sprite9;

    public useTooltipArrow = false;
    public arrow?: Graphics;
    constructor(text = "", public style?: TextStyle | Partial<TextStyleOptions>, private options?: ThemeTextOptions){
        super();

        this.background = new ContainerBase();
        this.addChild(this.background);

        this.content = new HList();
        this.content.align = "CENTER";
        this.addChild(this.content);

        if (text) {
            this.text = text;
        }
    }

    private _text: string = "";
    get text() { return this._text; }
    set text(value: string) {
        if (value == this._text) return;
        this._text = value;
        this.updateContent();
    }

    public updateContent() {
        this.content.removeAllChildren();
        this.background.removeAllChildren();

        this.content.gap = this.iconGap;

        if (this.text) {
            this.textLabel = new SimpleText(this.text, this.style, this.options?.upperCase, this.options?.maxWidth);
            this.content.addChild(this.textLabel);
            // console.log("text", this.textLabel.getBounds(), this.textLabel.getLocalBounds(), this.text, this.style);
        }

        if (this.icon) {
            if (this.iconPosition == "MIN") {
                this.content.addChildAt(this.icon, 0);
            } else {
                this.content.addChild(this.icon);
            }
            this.icon.position.y = -(this.fontOffsetY + 2);
        }

        this.content.updateLayout();
        const contentBounds = this.content.getLocalBounds();
        // console.log("themetext contentBounds", contentBounds, this.content.getBounds());
        const bgWidth = this.fixedWidth ? this.fixedWidth 
            : Math.max(contentBounds.width + this.outsideBuffer * 2 + this.invisibleBuffer * 2, this.minWidth);

        const bgHeight = this.fixedHeight ? this.fixedHeight
            : Math.max(contentBounds.height + this.outsideBuffer * 2 + this.invisibleBuffer * 2, this.minHeight);

        this.content.position.x = bgWidth * 0.5 - contentBounds.width * 0.5;
        this.content.position.y = bgHeight * 0.5 - contentBounds.height * 0.5 + this.fontOffsetY;

        if (this.backgroundBitmap) {
            this.bitmapBg = new Sprite9(this.backgroundBitmap, new Point(bgWidth, bgHeight), this.backgroundRect);
            this.background.addChild(this.bitmapBg);
        }

        if (this.useTooltipArrow) {
            if (!this.arrow) {
                this.arrow = new Graphics();
                this.arrow.fill({ color: this.backgroundColor, alpha: this.backgroundAlpha});
                this.arrow.moveTo(-8,0);
                this.arrow.lineTo(0,20);
                this.arrow.lineTo(8,0);
                this.background.addChild(this.arrow);
            }
            this.arrow.position.x = bgWidth * 0.5;
            this.arrow.position.y = bgHeight;
        }
    }

    public getRendered() {
        this.updateContent();
        return SceneGraph.snapShotWithRenderer(null, this);
    }

    public static getString (stringId:string, language = "se"):string { //TODO: move strings to strings database
        if (stringId.length <= 1) {
            return stringId;
        }
        return stringId;
    }
}