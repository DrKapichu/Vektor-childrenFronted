import { Container, Point, PointData } from "pixi.js";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { RndUtils } from "../logiclib/utils";
import { Tweener } from "../lib/Tweener";
import { CloudEffect } from "../ui/effects/ParticleExplosion";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { App } from "../App";

export class StarAnimation extends SimpleBitmap {
    public static origin = new Point(0, 0);

    constructor(private targetPos: PointData, private playSound = true, startImmediately = true) {
        super("star01.png"); //PIXI.Texture.fromFrame(
        this.label = "starAnim";

        this.centerRegistrationPoint();
        //App.instance.currentPage.addChild(this);

        this.position.x = StarAnimation.origin.x;
        this.position.y = StarAnimation.origin.y;

        this.rotation = RndUtils.randomRange(-40,40);

        if (startImmediately) {
            this.startAnimation();
        }
    }

    static start(targetPos: PointData, parent?: Container, playSound = true) {
        const s = new StarAnimation(targetPos, playSound, false);
        (parent || App.instance.stage).addChild(s);
        s.startAnimation();
    }

    startAnimation() {
        if (!this.parent) {
            this.dispose();
            return;
        }
        this.visible = true;
        const duration = 0.5;
        Tweener.addTween(this, {time: duration, rotation: this.rotation+3});
        Tweener.addTween(this.position, {time: duration, transition: "easeInSine", x: this.targetPos.x});
        Tweener.addTween(this.scale, {time: duration, transition: "easeOutCubic", x: 0.2, y: 0.2});
        Tweener.addTween(this, { delay: duration * 0.7, time: duration * 0.3, alpha: 0.1});
        Tweener.addTween(this.position, {time: duration, transition: "easeOutCubic", y: this.targetPos.y, onComplete: () => this.dispose()});

        if (this.playSound) {
            const soundAlternatives = [
                "star_reward_1",
                "star_reward_2",
                "star_reward_3"
            ];
            ServiceProvider.instance.audio.play(RndUtils.randomItem(soundAlternatives), { category: "fx"});
        }
    }

    cancelAnimation() {
        if (this.parent) {
            const cloud = new CloudEffect();
            cloud.position.x = this.position.x;
            cloud.position.y = this.position.y;
            this.parent.addChild(cloud);
        }
        this.dispose();
    }
}
