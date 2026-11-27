import { CameraShake } from "../../CameraShake";
import { DoLater } from "../../../lib/DoLater";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { Tweener } from "../../../lib/Tweener";
import { RndUtils } from "../../../logiclib/utils";
import { AttackAnimationBase } from "./AttackAnimationBase";
import { Flare } from "../../Flare";
import { ParticleExplosion } from "../../../ui/effects/ParticleExplosion";

export class AttackAnimationFireRain extends AttackAnimationBase {

    private numParticles = 1;
    private numParticlesReachedTarget = 0;

    constructor(source: ContainerBase,
                target: ContainerBase,
                power = 0.5,
                private characterLayer: ContainerBase,
                onComplete?: () => void,
                private colorName = "green" ) {
        super (source, target, power, onComplete);
    }

    public addEffect(){
        const sourcePos = this.sourcePos;

        // add ground flare
        const sourceFlare = new Flare(60, this.colorName);
        sourceFlare.x = sourcePos.x;
        sourceFlare.y = sourcePos.y;
        sourceFlare.scale = 0.5 + 0.9 * this.power;
        this.addChild(sourceFlare);
        Tweener.addTween(sourceFlare, {time: 0.2 + 0.4 * this.power, alpha: 0.001, scale: 1.3 + 1.6 * this.power});

        // add raining particles
        this.numParticles = 1 + Math.round(this.power * 4);
        for (let i = 0; i < this.numParticles; i++) {
            new DoLater(this, this.spawnNewParticle, 0+i*0.2+0.15*Math.random());
        }

        if (this.parent) new CameraShake(this.parent, 3 + 20*this.power);
    }

    public spawnNewParticle() {
        // const startsounds = [
        //     "attack_firerain_start"];
        // SoundManager.instance.playEffect(Misc.randomItem(startsounds));
        const particle = new Flare(60, this.colorName);
        particle.x = this.targetPos.x - 50 + RndUtils.randomRange(0, 50);
        particle.y = -100;
        particle.scale = 0.7 + 0.3 * this.power;
        particle.scale.y *= 1.5;
        this.addChild(particle);

        const airTime = 0.5;
        Tweener.addTween(particle, {time: airTime, transition: "easeInSine", y: this.characterLayer.y, onComplete: () => {
            if (this.isDisposed) return;
            this.particleReachedTarget(particle);
        }});
    }

    public particleReachedTarget(particle: Flare) {
        this.numParticlesReachedTarget++;
        if (this.numParticlesReachedTarget == 1) {
            this.reachedTarget.dispatch();
        }
        // const endsounds = [
        //     "attack_firerain_impact_1",
        //     "attack_firerain_impact_2",
        //     "attack_firerain_impact_3"];
        // SoundManager.instance.playEffect(Misc.randomItem(endsounds));

        particle.scale = particle.scale.x * 3;
        Tweener.addTween(particle, { delay: 0.1, time: 0.3, scale: 0.5, alpha: 0.001});

        const duration = 0.4;
        const explosion = new ParticleExplosion(`flare_${this.colorName}01.png`, Math.round(6), duration);
        explosion.startScale = 0.5;
        explosion.x = particle.x;
        explosion.y = particle.y;
        this.addChild(explosion);

        if (this.parent) new CameraShake(this.parent, 30 + 20 * this.power);

        if (this.numParticlesReachedTarget == this.numParticles) {
            new DoLater(this, this.reachedTargetComplete, duration+0.1);
        }
    }

    public reachedTargetComplete() {
        this.dispose();
    }

    public dispose() {
        for (const c of this.children) {
            Tweener.removeTweens(c);
        }
        super.dispose();
    }
}