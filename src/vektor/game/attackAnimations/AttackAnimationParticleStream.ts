import { Point } from "pixi.js";
import { AttackAnimationBase } from "./AttackAnimationBase";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { Tweener } from "../../../lib/Tweener";
import { CameraShake } from "../../CameraShake";
import { FollowTargetsBehavior } from "../../../lib/graphics/behaviors/FollowTargetsBehavior";
import { Flare } from "../../Flare";

export class AttackAnimationParticleStream extends AttackAnimationBase {
    private particles: Flare[] = [];
    private targetPoints: Point[] = [];
    private totalParticlesToSpawn = 0;
    private totalParticlesInAir = 0;
    private timeBetween = 0;
    private firstHasReachedTarget = false;

    constructor(source: ContainerBase,
                target: ContainerBase,
                power = 0.5,
                onComplete?: () => void,
                private colorName = "green") {
        super(source, target, power, onComplete);
    }

    public addAttackEffect(){
        this.particles = [];
        this.targetPoints = [];

        super.addAttackEffect();

        this.totalParticlesInAir = 0;
        this.totalParticlesToSpawn = Math.round(3 + this.power * 8);
        this.timeBetween = Math.min(0.02, 0.8 / this.totalParticlesToSpawn);

        const numPoints = 4;
        for (let i = 1; i < numPoints+1; i++) {
            const percentage = i / numPoints;
            const point = new Point(
                this.sourcePos.x * (1 - percentage) + this.targetPos.x * percentage,
                i == numPoints
                    ? this.targetPos.y
                    : this.sourcePos.y * (1 - percentage) + this.targetPos.y * percentage - Math.random() * 180
            );
            this.targetPoints.push(point);
        }
    }

    private lastFlareTime = 0;
    public update(delta: number) {
        if (!this.target || !this.target.parent) { //TODO: shouldn't happen
            return;
        }

        this.targetPoints[this.targetPoints.length-1] = this.targetPos;

        const now = Date.now();
        if (this.totalParticlesToSpawn > 0 && this.lastFlareTime + this.timeBetween * 1000 < now){
            // var startsounds = [
            //     "attack_particlestream_start"];
            // SoundManager.instance.playEffect(Misc.randomItem(startsounds));
            const flare = new Flare(80, this.colorName);
            flare.scale = .1;
            Tweener.addTween(flare, {time: 1, scale: 0.45 + Math.random() *0.3 * this.power});
            flare.position = this.sourcePos;
            // flare.x=sourcePos.x;
            // flare.y=sourcePos.y;
            const followBehavior = new FollowTargetsBehavior(flare, flare, this.targetPoints);
            followBehavior.accelerationFactor = 0.07 + 0.1 * Math.random();
            followBehavior.completed.add(() => this.foundTarget(flare), this);
            this.addChild(flare);
            this.particles.push(flare);
            this.totalParticlesToSpawn--;
            this.totalParticlesInAir++;
            this.lastFlareTime = now;
        }
    }

    public foundTarget(flare: Flare) {
        flare.scale = 1.0 + 0.7 * this.power;
        Tweener.addTween(flare, {time: 0.2, uniformScale:0.5, alpha: 0.1, onComplete: () => {
            if (this.isDisposed) return;
            this.foundTargetComplete(flare)
        }});

        if (!this.firstHasReachedTarget) {
            this.firstHasReachedTarget = true;
            this.reachedTarget.dispatch();

            if (this.parent) new CameraShake(this.parent, 5+30*this.power);
        }
    }

    public foundTargetComplete(flare: Flare){
        this.totalParticlesInAir--;
        flare.dispose();
        if (this.totalParticlesToSpawn == 0 && this.totalParticlesInAir == 0) {
            this.dispose();
        }
    }

    public dispose(){
        super.dispose();
        // this.particles=null;
        // this.targetPoints=null;
    }
}
