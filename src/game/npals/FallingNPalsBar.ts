import { Texture } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { RevealEffect } from "../../ui/effects/ParticleExplosion";

export class FallingNPalsBar extends ContainerBase {
    private graphics: SimpleBitmap;

    constructor(defaultTexture: Texture, private highlightedTexture: Texture) {
        super();
        this.graphics = new SimpleBitmap(defaultTexture);
        this.addChild(this.graphics);
        this.centerContent();
    }

    public fillBar() {
        this.removeChild(this.graphics);
        this.graphics = new SimpleBitmap(this.highlightedTexture);
        this.addChild(this.graphics);
        this.centerContent();
        new RevealEffect(this, 0, "POP", false);
    }

    private centerContent() {
        this.pivot.x = this.getLocalBounds().width * 0.5;
        this.pivot.y = this.getLocalBounds().height * 0.5;
    }
}