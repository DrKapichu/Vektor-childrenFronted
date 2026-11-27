import { Container, Point, Rectangle, Texture, Sprite } from "pixi.js";
import { AssetLoader } from "../../AssetLoader";

export class Sprite9 extends Container {
    private sourceRects = new Map<string, Rectangle>();
    private scale9Sprites: any[] = [];
    private _baseTexture: Texture;

    constructor(texture: Texture | string, size: Point, scale9Grid?: Rectangle) {
        super();

        this.cacheAsTexture(false); //this.cacheAsBitmap = false;

        let frame: Rectangle;
        let baseTexture: Texture;
        if (typeof texture === "string") {
            baseTexture = AssetLoader.getAssetOrThrow(texture).data;
            if (!baseTexture) throw new Error(`bad scale9 tx: ${texture}`);
            frame = baseTexture.frame;
        } else {
            baseTexture = texture;
            frame = new Rectangle(0, 0, texture.width, texture.height);
        }
        this._baseTexture = baseTexture;
        if (!scale9Grid) {
            const fact = 0.4;
            scale9Grid = new Rectangle(
                Math.round(frame.width * fact), Math.round(frame.height * fact),
                Math.round(frame.width * (1 - fact * 2)), Math.round(frame.height * (1 - fact * 2)));
        }
        const s9g = scale9Grid; // Stupid typing

        function getWaypoints(getValue: (r: Rectangle) => number, getSize: (r: Rectangle) => number) {
            return [0, getValue(s9g), getValue(s9g) + getSize(s9g), getSize(frame)].map(o => o + getValue(frame));
        }
        const cols = getWaypoints(r => r.x, r => r.width);
        const rows = getWaypoints(r => r.y, r => r.height);
        // console.log("grid cols rows", scale9Grid, cols, rows);

        const sourceRects = [...Array(3).keys()].map(y => [...Array(3).keys()].map(x => ({ x: x, y: y }))).flat()
            .map(pt => ({ key: pt, value: new Rectangle(cols[pt.x], rows[pt.y], Math.abs(cols[pt.x + 1] - cols[pt.x]), Math.abs(rows[pt.y + 1] - rows[pt.y])) }));

        sourceRects.forEach(o => this.sourceRects.set(`${o.key.x},${o.key.y}`, o.value));
        // console.log("sourceRects", this.sourceRects);

        this.scale9Sprites = sourceRects.map(rct => {
            const tx = new Texture({ source: baseTexture.source, frame: rct.value });
            // const tx = new Texture(baseTexture, origin, new Rectangle(), new Rectangle(), 0);
            return new Sprite(tx);
        });
        this.scale9Sprites.forEach(o => this.addChild(o));
        this.setFrameSize(size);
    }

    get texture() { return this._baseTexture; }

    private getSourceRect(id: { x: number; y: number; }) {
        return this.sourceRects.get(`${id.x},${id.y}`) || new Rectangle();
    }

    get width() { return this.getBounds(true).width; }
    get height() { return this.getBounds(true).height; }

    // setSize()
    setFrameSize(size: Point) {
        if (size.x <= 0 || size.y <= 0) {
            this.visible = false;
            return;
        }
        this.visible = true;
        const tlRect = this.getSourceRect({ x: 0, y: 0 });
        const brRect = this.getSourceRect({ x: 2, y: 2 });
        const midRect = this.getSourceRect({ x: 1, y: 1 });

        const fixedWidth = tlRect.width + brRect.width;
        const middleWidthFactor = Math.max(0, size.x - fixedWidth) / midRect.width;
        const overAllWidthFactor = middleWidthFactor > 0 ? 1 : size.x / fixedWidth;

        const fixedHeight = tlRect.height + brRect.height;
        const middleHeightFactor = Math.max(0, size.y - fixedHeight) / midRect.height;
        const overAllHeightFactor = middleHeightFactor > 0 ? 1 : size.y / fixedHeight;

        let hOffset = 0;
        let vOffset = 0;
        for (let h = 0; h < 3; h++) {
            for (let w = 0; w < 3; w++) {
                const bitmap = this.scale9Sprites[h * 3 + w];
                bitmap.position.x = Math.round(hOffset);
                bitmap.position.y = Math.round(vOffset);
                bitmap.width = Math.round(bitmap.texture.frame.width * (w == 1 ? middleWidthFactor : overAllWidthFactor));
                bitmap.height = Math.round(bitmap.texture.frame.height * (h == 1 ? middleHeightFactor : overAllHeightFactor));
                // console.log("bmp w/h", bitmap.width, bitmap.height);
                hOffset += Math.round(bitmap.width);
            }
            hOffset = 0;
            vOffset += Math.round(this.scale9Sprites[h * 3].height);
        }
    }
    dispose() {
        for (let i = this.children.length - 1; i > -1; i--)
            if (this.children[i].hasOwnProperty("dispose")) (<any>this.children[i]).dispose();
        if (this.parent) this.parent.removeChild(this);
    }
}
