import { Container, Graphics } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { DoLater } from "../../lib/DoLater";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { RndUtils } from "../../logiclib/utils";
import { Trigonometry } from "../../utilsPixi";
import { Tweener } from "../../lib/Tweener";
import { SignalX0 } from "../../logiclib/signals";

export class ParticleExplosion extends ContainerBase {
    startScale: number;
    constructor(private bitmapId: string, private numParticles = 6, private duration = 0.3, private distance = 80, delay = 0) {
        super();
        this.startScale = 0.7;
        new DoLater(this, this.createExplosion, delay);
    }
    createExplosion() {
        for (let i = 0; i < this.numParticles; i++) {
            const particle = new SimpleBitmap(this.bitmapId);
            particle.centerRegistrationPoint();
            this.addChild(particle);
            const direction = Trigonometry.angleToVector(i * (360 / this.numParticles) + RndUtils.randomRange(-30, 30));
            const length = this.distance + RndUtils.randomRange(0, 50);
            particle.rotation = RndUtils.randomRange(0, 360);
            particle.scale.x = particle.scale.y = this.startScale;
            Tweener.addTween(particle, { time: this.duration, x: direction.x * length, y: direction.y * length, alpha: 0, transition: "easeOutExpo" });
        }
        new DoLater(this, this.dispose, this.duration);
    }

    dispose() {
        DoLater.removeAllObjectFunctions(this);
        super.dispose();
    }
}

export class CloudEffect extends ParticleExplosion {
    constructor(delay = 0) {
        super("cloud01.png", 5, 0.3 * 10, 60, delay);
    }
    static addMulti(parent: Container, num = 6) {
        const bounds = parent.getLocalBounds();
        const result: CloudEffect[] = [];
        for (let i = 0; i < num; i++) {
            const cloud = new CloudEffect();
            cloud.x = RndUtils.randomRange(bounds.x, bounds.x + bounds.width);
            cloud.y = RndUtils.randomRange(bounds.y, bounds.y + bounds.height);
            parent.addChild(cloud);
            result.push(cloud);
        }
        return result;
    }
}

export type RevealEffectType = "DEFAULT" | "MOVE_UP" | "POP" | "FADE_IN" | "NONE";

export class RevealEffect {
    private _complete = new SignalX0();
    public complete = this._complete.consumer;
    completePromise() {
        return new Promise<void>((res) => {
            res(); // if (this.isDisposed) 
            // this.complete.add(res);
            this._complete.dispatch();
        });
    }
    constructor(
        protected target: Container,
        delay: number,
        protected type?: RevealEffectType,
        private playSound = false,
        private duration = 0.4,
        private startScaleFactor = 0.6
    ) {
        this.target.visible = false;
        new DoLater(this, this.startTween, delay);
    }
    
    startTween() {
        this.target.visible = true;

        if (this.type == "DEFAULT") {
            this.type = "MOVE_UP";
        }

        if (this.type == "MOVE_UP") {
            this.target.position.y += 120;
            this.target.alpha = 0.3;
            Tweener.addTween(this.target, { time: 0.2, y: this.target.position.y, alpha: 1, onComplete: () => this.onComplete() });

        } else if (this.type == "POP") {
            const bounds = this.target.getLocalBounds();
            const endX = this.target.position.x;
            const endY = this.target.position.y;
            const endScale = this.target.scale.x;
            const offsetFactor = 1 - this.startScaleFactor;
            this.target.position.x += (bounds.width * 0.5 + bounds.x * 0.5 - this.target.pivot.x) * offsetFactor * endScale;
            this.target.position.y += (bounds.height * 0.5 + bounds.y * 0.5 - this.target.pivot.y) * offsetFactor * endScale;
            this.target.scale.x = endScale * this.startScaleFactor;
            this.target.scale.y = endScale * this.startScaleFactor;

            Tweener.addTween(this.target.position, { time: this.duration, transition: "easeOutElastic", x: endX, y: endY });
            Tweener.addTween(this.target.scale, { time: this.duration, transition: "easeOutElastic", x: endScale, y: endScale, onComplete:() => this.onComplete() });
        }
    }

    protected onComplete() {
        this._complete.dispatch();
        this.dispose();
    }

    private isDisposed = false;
    dispose() {
        this.isDisposed = true;
    }
}

export class FadeInEffect extends RevealEffect {
    constructor(target: Container, delay: number, type?: RevealEffectType, playSound?: boolean) {
        super(target, delay, type, playSound);
    }

    startTween() {
        if (this.type == "FADE_IN") {
            this.target.visible = true;
            this.target.alpha = 0.0;
            Tweener.addTween(this.target, { time: 0.4, alpha: 1, onComplete: () => this.onComplete()});
        } else {
            super.startTween();
        }
    }
}

export class CircleEffect extends ContainerBase {
    private graphics = new Graphics();
    constructor(delay = 0, color = 0xFFFFFF) {
        super();
        this.graphics.stroke({ width: 10, color: color, alpha: 1 });
        this.graphics.circle(0, 0, 70);
        this.addChild(this.graphics);
        this.visible = false;
        new DoLater(this, this.startEffect, delay);
    }

    startEffect() {
        this.visible = true;
        this.alpha = 0.99;
        this.scale = 0.1;
        Tweener.addTween(this, { time: 0.5, alpha: 0.0001, scale: 1, transition: "easeOutExpo" });
        new DoLater(this, this.dispose, 0.5);
    }
}

export class StarExplosion extends ParticleExplosion {
    constructor(delay = 0) {
        console.log("StarExplosion");
        super("star01.png", 7, 0.7, 80, delay);
    }

    public createExplosion () {
        super.createExplosion();
        //TODO: SoundManager.instance.playEffect("star_explosion_1");
    }
}
