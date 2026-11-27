import { Graphics, Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { MathUtils } from "../logiclib/utils";
import { Sprite9 } from "../lib/graphics/ui/Sprite9";

export class ProgressBar extends ContainerBase {
    private background: Sprite9;
    private bar: Sprite9;
    private progressMask: Graphics;

    constructor(protected barWidth = 200, protected barHeight = 35, public min = 0, public max = 100,
        startValue = 0, barFrameId = "buttonFrame01.png", barFrameRect = new Rectangle(14, 14, 1, 1),
        backgroundFrameId = "progressBarBackground.png", backgroundFrameRect = new Rectangle(14, 14, 1, 1), 
        protected barOffsetHeight = 2, protected barOffsetY = 0, protected bitmapScale = 1)
    {
        super();

        const scaledBgFrameRect = new Rectangle(backgroundFrameRect.x * this.bitmapScale, backgroundFrameRect.y * this.bitmapScale, backgroundFrameRect.width * this.bitmapScale, backgroundFrameRect.height * this.bitmapScale);
        this.background = new Sprite9(backgroundFrameId, new Point(this.barWidth * this.bitmapScale, this.barHeight * this.bitmapScale), scaledBgFrameRect);
        this.background.scale.x = 1 / this.bitmapScale;
        this.background.scale.y = 1 / this.bitmapScale;
        this.background.label = "bg";
        this.addChild(this.background);

        const scaledBarFrameRect = new Rectangle(barFrameRect.x * this.bitmapScale, barFrameRect.y * this.bitmapScale, barFrameRect.width * this.bitmapScale, barFrameRect.height * this.bitmapScale);
        this.bar = new Sprite9(barFrameId, new Point(0, this.barHeight * this.bitmapScale), scaledBarFrameRect);
        this.bar.y = this.barOffsetY * this.bitmapScale;
        this.bar.scale.x = 1 / this.bitmapScale;
        this.bar.scale.y = 1 / this.bitmapScale;
        this.bar.visible = false;
        this.bar.label = "bar";
        this.addChild(this.bar);

        this.progressMask = new Graphics();
        this.progressMask.label = "mask";
        this.bar.addChild(this.progressMask);
        this.bar.mask = this.progressMask;

        if (startValue > 0) {
            this.value = startValue;
        }
    }

    private _value: number = 0;
    get value() { return this._value; }
    set value(val: number) {
        this._value = val;
        this.updateBar();
    }

    protected updateBar() {
        if (this.isDisposed) { return; }
        const limitedValue = MathUtils.limitRange(this._value, this.min, this.max);

        if (limitedValue == 0) {
            this.bar.visible = false;
            return;
        }
        this.bar.visible = true;
        const size = new Point(this.barWidth * this.bitmapScale * 1, this.barHeight * this.bitmapScale + this.barOffsetHeight);
        this.bar.setFrameSize(size);

        if (limitedValue == this.max) {
            this.bar.mask = null;
            this.progressMask.visible = false;
            return;
        }

        this.bar.mask = this.progressMask;
        this.progressMask.visible = true;
        const percentage = ((limitedValue - this.min) / (this.max - this.min));
        const bounds = new Rectangle(0, 0, size.x, size.y);
        this.progressMask.clear();
        this.progressMask.fill({color: 0xFFFFFF, alpha: 1 });
        this.progressMask.rect(0, 0, bounds.width * percentage, bounds.height);
        this.progressMask.fill();
    }
}
