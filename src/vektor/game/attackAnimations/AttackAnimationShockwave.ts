import { CameraShake } from "../../CameraShake";
import { DoLater } from "../../../lib/DoLater";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../../lib/graphics/SimpleBitmap";
import { Tweener } from "../../../lib/Tweener";
import { AttackAnimationBase } from "./AttackAnimationBase";
import { Flare } from "../../Flare";

export class AttackAnimationShockwave extends AttackAnimationBase {
    private wave?: SimpleBitmap;
    private sourceFlare?: Flare;

    constructor(source: ContainerBase,
                target: ContainerBase,
                power = 0.5,
                private characterLayer: ContainerBase,
                onComplete?: () => void,
                private colorName = "green" ) {
        super(source, target, power, onComplete);
    }

    public addAttackEffect() {
        const sourcePos = this.sourcePos;

        // add flare
        this.sourceFlare = new Flare(60, this.colorName);
        this.sourceFlare.x = sourcePos.x;
        this.sourceFlare.y = this.characterLayer.y;
        this.sourceFlare.scale = 1 + 2 * this.power;
        this.sourceFlare.scale.x *= 1.4;
        this.addChild(this.sourceFlare);
        Tweener.addTween(this.sourceFlare, { delay: 0.05, time: 0.2 + 0.4 * this.power, alpha: 0.001, scale: 1.3 + 1.6 * this.power});

        // SoundManager.instance.playEffect("attack_shockwave_start");
        // add shockwave
        this.wave = new SimpleBitmap(`shockwave_${this.colorName}01.png`);
        this.wave.blendMode = "add";
        this.wave.centerRegistrationPoint();
        this.wave.x = sourcePos.x - this.characterLayer.x;
        this.wave.y = 0;

        const scaleRatio = 0.07;
        this.wave.scale.x = 0.5;
        this.wave.scale.y = this.wave.scale.x * scaleRatio;
        this.wave.alpha = 0.4 + 0.6 * this.power;

        this.characterLayer.addChildAt(this.wave, 0);

        const duration = 0.3;
        Tweener.addTween(this.wave, { time: duration, alpha:0.005, transition: "linear"});
        const targetScale = 4;
        Tweener.addTween(this.wave.scale, {time: duration, x: targetScale * 2, y: targetScale * scaleRatio, transition: "easeOutExpo"});

        super.addAttackEffect();

        if (this.parent) new CameraShake(this.parent,  5 + 75 * this.power);

        new DoLater(this, this.dispose, duration+0.05);
        new DoLater(this, ()=>{this.reachedTarget.dispatch();}, 0.1);
    }

    public dispose(){
        if (this.wave) {
            // this.wave.dispose();
        }
        super.dispose();
    }
}
