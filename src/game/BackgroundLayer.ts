import { AssetLoader } from "../lib/AssetLoader";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";

export class BackgroundLayer extends ContainerBase {
    private totalWidth = 0;

    constructor(private visibleWidth = 1024, private scrollFactor = 1, private overlap = 10, private prefix = "forest01_0",
        private suffix = ".psd", private bitmapScale = 1, private topAligned = false
    ) {
        super();
        this.init();
    }

    public init() {
        let filledScreen = false;
        let offsetX = 0;
        while (!filledScreen) {
            if (offsetX > this.visibleWidth) {
                filledScreen = true;
            }
            const assetName = `${this.prefix}${this.suffix}`;
            // const assetName = `${this.prefix}${RndUtils.randomRange(1, this.numAlternatives)}${this.suffix}`;
            const asset = AssetLoader.getAsset(assetName)?.data;
            if (!asset) {
                console.warn("Missing BgLayer asset", assetName);
            }
            const newBitmap = asset ? new SimpleBitmap(asset) : new ContainerBase();
            newBitmap.x = offsetX;
            newBitmap.scale = this.bitmapScale;
            if (!this.topAligned) {
                newBitmap.y = -newBitmap.height;
            }
            this.addChild(newBitmap);
            offsetX += newBitmap.width - this.overlap;
        }
        this.totalWidth = offsetX;
        this.setScrollValue(0);
    }

    public setScrollValue(value: number) {
        this.x = value * this.scrollFactor;

        for (let i = 0; i < this.children.length; i++) {
            const child = this.children[i];
            while (child.x > -this.x + this.visibleWidth) {
                child.x -= this.totalWidth;
            }
            while (child.x + child.width < -this.x) {
                child.x += this.totalWidth;
            }
        }
    }
}
