import { ImageSource, ObservablePoint, Point, Sprite, Texture } from "pixi.js";
import { AssetLoader } from "../AssetLoader";
import { ContainerBase } from "./ContainerBase";

export type TextureInitArgs = { base64?: string, asset?: string | Texture, promise?: (() => Promise<Texture>) };

export class SimpleBitmap extends ContainerBase {
    private _bitmapName: string = "";
    get bitmapName() { return this._bitmapName; }

    private sprite: Sprite;
    constructor(bitmap: string | Texture | TextureInitArgs) {
        super();
        this.sprite = new Sprite();
        this.addChild(this.sprite);
        // console.log("smbmp", bitmap);
        this.texture = bitmap;
        //this.sprite.anchor
    }

    get anchor() { return this.sprite.anchor; }
    set anchor(val: Point | ObservablePoint) { this.sprite.anchor = val; }

    centerRegistrationPoint() {
        // const bounds = this.getLocalBounds();
        this.sprite.anchor = { x: 0.5, y: 0.5 }; //{ x: bounds.width / 2, y: bounds.height / 2 };
    }

    static textureFromBase64(b64: string): Promise<Texture> {
        if (b64.length === 0)
            console.warn("No b64");
        
        // console.log("b64 data", b64.substring(0, 30));
        const image = new Image();
        return new Promise<Texture>((res, rej) => {
            image.onload = () => {
                const source = new ImageSource({ resource: image });
                const texture = new Texture({ source });
                texture._source.scaleMode = "linear";
                res(texture as Texture);
            }
            image.src = b64;
        });
    }

    set textureName(value: string) { this.texture = value; }
    get textureName() { return this._bitmapName || this.sprite.texture?._source?._resourceId?.toString() || ""; }
    set texture(value: string | Texture | TextureInitArgs) {
        if (value == null) {
            return;
        }
        if (typeof value === "string") {
            this.setBitmap(value);
            this.label = value;
        } else if (value instanceof Texture) {
            this.sprite.texture = value;
        } else if (value.asset) {
            this.texture = value.asset;
        } else if (value.base64) {
            this.texture = { promise: () => SimpleBitmap.textureFromBase64(value.base64 || "") }
        } else if (!!value.promise) {
            value.promise().then(tx => this.sprite.texture = tx);
        }
    }
    get texture() { return this.sprite.texture; } 

    private setBitmap(bitmapName: string) {
        this._bitmapName = bitmapName;
        this.sprite.texture = AssetLoader.getAsset(bitmapName)?.data;
     }

     destroyTexture() {
        this.sprite.texture.destroy();
     }
     dispose() {
        super.dispose();
     }
}
