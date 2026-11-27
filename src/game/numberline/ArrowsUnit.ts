import { Bounds, Graphics, Sprite, Texture } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";

export class ArrowsUnit extends ContainerBase {

    public progress = 0;
    public validatedProgress = 0;
    public lastprogress = 0;
    public lastValidatedProgress = 0;

    private activeMask: Graphics;
    private fadedMask: Graphics;
    private standardMask: Graphics;

    private activeSprite: Sprite;
    private fadedSprite: Sprite;
    private standardSprite: Sprite;
    private bounds: Bounds;

    constructor(standard: Texture, down?: Texture) {
        super();

        this.fadedSprite = new Sprite(down);
        this.addChild(this.fadedSprite);

        this.standardSprite = new Sprite(standard);
        this.addChild(this.standardSprite);
        
        this.activeSprite = new Sprite(down);
        this.addChild(this.activeSprite);

        this.bounds = this.getLocalBounds().clone();
        this.bounds.width -= this.bounds.x;

        this.fadedSprite.alpha = 0.3;

        this.fadedMask = new Graphics();
        // this.fadedSprite.addChild(this.fadedMask);
        this.fadedSprite.mask = this.fadedMask;


        this.activeMask = new Graphics();
        // this.activeSprite.addChild(this.activeMask);
        this.activeSprite.mask = this.activeMask;

        this.standardMask = new Graphics();
        // this.standardSprite.addChild(this.standardMask);
        this.standardSprite.mask = this.standardMask;
    }

    public updateGraphics() {
        if (this.validatedProgress != 0 && Math.abs(this.validatedProgress) < 1) {
            this.fadedSprite.mask = this.fadedMask;
            this.fadedSprite.visible = true;
            this.fadedMask.clear();
            this.fadedMask.fill({ color: 0xFFFFFF, alpha: 0.3 });
            if (this.validatedProgress >= 0)
                this.fadedMask.rect(0, 0, this.bounds.width * this.validatedProgress, this.bounds.height);
            if (this.validatedProgress < 0)
                this.fadedMask.rect(this.bounds.width, 0, this.bounds.width * this.validatedProgress, this.bounds.height);
            this.fadedMask.fill();
        } else {
            this.fadedSprite.mask = null;
            this.fadedSprite.visible = this.validatedProgress != 0;
        }
        if (((Math.abs(this.validatedProgress) < 1 && this.validatedProgress != 0) || ((Math.abs(this.progress) < 1) && this.progress != 0))) {
            this.activeSprite.mask = this.activeMask;
            this.activeSprite.visible = true;
            this.activeMask.clear();
            this.activeMask.fill({ color: 0xFFFFFF, alpha: 0 });
            if (this.validatedProgress >= 0)
                this.activeMask.rect(0, 0, this.bounds.width * (Math.min(this.validatedProgress, this.progress)), this.bounds.height);
            if (this.validatedProgress < 0)
                this.activeMask.rect(this.bounds.width, 0, this.bounds.width * (Math.max(this.validatedProgress, this.progress)), this.bounds.height);
            this.activeMask.fill();
        } else {
            this.activeSprite.mask = null;
            this.activeSprite.visible = Math.min(Math.abs(this.validatedProgress), Math.abs(this.progress)) != 0;
        }

        if (this.progress != 0 && Math.abs(this.progress) < 1) {
            this.standardSprite.mask = this.standardMask;
            this.standardSprite.visible = true;
            this.standardMask.clear();
            this.standardMask.fill({ color: 0xFFFFFF, alpha: 0 });
            if (this.progress >= 0)
                this.standardMask.rect(0, 0, this.bounds.width * this.progress, this.bounds.height);
            if (this.progress < 0)
                this.standardMask.rect(this.bounds.width, 0, this.bounds.width * this.progress, this.bounds.height);
            this.standardMask.fill();
        } else {
            this.standardSprite.mask = null;
            this.standardSprite.visible = this.progress != 0;
        }

        if (this.validatedProgress == 0 && this.lastValidatedProgress > 0) {
            const cloud = new CloudEffect();
            cloud.position.x = this.position.x;
            cloud.position.y = this.position.y;
            if (this.parent) this.parent.addChild(cloud);
        }
        this.lastprogress = this.progress;
        this.lastValidatedProgress = this.validatedProgress;
    }
}
