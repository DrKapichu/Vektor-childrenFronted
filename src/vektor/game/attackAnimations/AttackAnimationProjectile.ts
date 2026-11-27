import { Point } from "pixi.js";
import { CameraShake } from "../../CameraShake";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { Tweener } from "../../../lib/Tweener";
import { AttackAnimationBase } from "./AttackAnimationBase";
import { FollowTargetsBehavior } from "../../../lib/graphics/behaviors/FollowTargetsBehavior";
import { DoLater } from "../../../lib/DoLater";
import { Flare } from "../../Flare";
import { ParticleExplosion } from "../../../ui/effects/ParticleExplosion";

export class AttackAnimationProjectile extends AttackAnimationBase {
    private totalParticlesToSpawn = 0;
    private totalParticlesInAir = 0;
    private timeBetween = 0;
    private projectile?: Flare;
    private projectTileScale = 1;

    constructor(source: ContainerBase,
                target: ContainerBase,
                power = 0.5,
                onComplete?: () => void,
                private colorName="green" ) {
        super (source, target, power, onComplete);
    }

    public addAttackEffect() {
        this.projectTileScale = 0.2;
        this.projectile = new Flare(80, this.colorName);

        this.projectile.x = this.sourcePos.x * 0.9 + this.targetPos.x * 0.1;
        this.projectile.y = this.sourcePos.y - 150;

        this.projectile.scale = this.projectTileScale;
        this.projectile.alpha = 0;
        //this.projectile.alpha=0;
        this.addChild(this.projectile);

        super.addAttackEffect();

        this.totalParticlesInAir=0;
        this.totalParticlesToSpawn=Math.round(3+this.power*8);
        this.timeBetween=Math.min(0.15, 0.8/this.totalParticlesToSpawn);

        if (this.parent) new CameraShake(this.parent, 3 + 20*this.power);
    }

    private lastFlareTime=0;
    public update(delta: number) {
        if (!this.projectile) return;
        this.projectile.rotation += delta * 0.001;

        const now = Date.now();
        if (this.totalParticlesToSpawn > 0 && this.lastFlareTime + this.timeBetween * 1000 < now){
            // var endsounds = [
            //     "attack_projectile_start_1",
            //     "attack_projectile_start_2",
            //     "attack_projectile_start_3"];
            // SoundManager.instance.playEffect(Misc.randomItem(endsounds));
            const flare = new Flare(20, this.colorName, false, 0, 0, 0);
            flare.scale = 0.0;
            Tweener.addTween(flare, {time: 0.4, scale: 0.5 + 0.5 * this.power});
            flare.position = this.sourcePos;
            // flare.x=sourcePos.x;
            // flare.y=sourcePos.y;
            const targetPoints=[];
            targetPoints.push(new Point(
                this.projectile.x * 0.5 + this.sourcePos.x * 0.5 + (-0.5 + Math.random()) * 120, 
                this.projectile.y * 0.5 + this.sourcePos.y * 0.5));
            targetPoints.push(new Point(this.projectile.x, this.projectile.y -20));

            const followBehavior = new FollowTargetsBehavior(flare, flare, targetPoints);
            followBehavior.accelerationFactor=0.07+ 0.15*Math.random(); //0.1
            followBehavior.airResistance=0.99;
            followBehavior.endDistanceThreshold=20;
            followBehavior.completed.add(() => this.foundProjectile(flare), this);
            this.addChild(flare);
            this.totalParticlesToSpawn--;
            this.totalParticlesInAir++;
            this.lastFlareTime=now;
        }
    }

    public foundProjectile(flare: ContainerBase){
        if (this.isDisposed) { return; }

        flare.dispose();

        if (!this.projectile) return;
        this.projectile.alpha = 1;
        this.projectTileScale += 0.2;
        Tweener.addTween(this.projectile, {time: 0.01, scale: this.projectTileScale, onComplete:()=>{this.foundProjectileComplete(flare)}});
    }

    public foundProjectileComplete (flare: ContainerBase){
        if (!this.projectile) return;
        this.totalParticlesInAir--;
        if (this.totalParticlesToSpawn == 0 && this.totalParticlesInAir == 0){
            //console.log(foundProjectileComplete);
            Tweener.addTween(this.projectile, { delay: 0.1, time: 0.3, x: this.targetPos.x, y: this.targetPos.y, transition: "easeInSine", onComplete: () => {
                if (this.isDisposed) return;
                this.onReachedTarget();
            }});
        }
    }

    public onReachedTarget (){
        const duration = 0.4;
        const explosion = new ParticleExplosion(`flare_${this.colorName}01.png`, Math.round(3 + 5 * this.power), duration);
        explosion.startScale = 0.5;
        explosion.position = this.targetPos;
        // explosion.x=targetPos.x;
        // explosion.y=targetPos.y;
        this.addChild(explosion);
        // var endsounds = [
        //     "attack_projectile_end_1",
        //     "attack_projectile_end_2",
        //     "attack_projectile_end_3"];
        // SoundManager.instance.playEffect(Misc.randomItem(endsounds));
        new DoLater(this, this.reachedTargetComplete, duration);

        if (this.projectile) {
            this.projectile.scale = this.projectTileScale * 1.7;
            Tweener.addTween(this.projectile, {delay: 0.1, time: 0.3, scale: 0.5, alpha: 0.001});
        } 

        this.reachedTarget.dispatch();

        if (this.parent) new CameraShake(this.parent, 5 + 45 * this.power);
    }

    public reachedTargetComplete() {
        this.dispose();
    }

    public dispose(){
        super.dispose();
        // this.projectile=null;
    }
}