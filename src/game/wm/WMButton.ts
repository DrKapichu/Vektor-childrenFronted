import { Texture } from "pixi.js";
import { AssetLoader } from "../../lib/AssetLoader";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { Tweener } from "../../lib/Tweener";
import { RectangleUtils } from "../../utilsPixi";


export class WMButton extends BitmapButton {
    constructor(id: string, txNameTemplate: string | Texture = "circleButton0{}.png", overTexture?: Texture, downTexture?: Texture) {
        if (typeof txNameTemplate == "string") {
            const names = [1, 2, 3]
                .map(o => txNameTemplate.replace("{}", `${o}`))
                .map(o => AssetLoader.getAsset(o)?.data);
            super(names[0], names[1], names[2], names[0]);
        } else {
            super(txNameTemplate, overTexture, downTexture, txNameTemplate);
        }
        this.pivot = RectangleUtils.getPoint(this.getLocalBounds());
        this.id = id;
        this.label = id;
    }

    flash(ms = 1000) {
        if (!this.clickFadeSprite) return;
        this.clickFadeSprite.visible = true;
        this.clickFadeSprite.alpha = 0;
        Tweener.addTween(this.clickFadeSprite, {
            time: ms / 1000,
            transition: "easeInOutExpo",
            onUpdate: (args) => {
                if (this.clickFadeSprite) this.clickFadeSprite.alpha = args.value > 0.5 ? 1 - args.value : args.value;
            },
            onComplete: () => {
                if (this.clickFadeSprite) this.clickFadeSprite.visible = false;
            }
        });
    }
}
