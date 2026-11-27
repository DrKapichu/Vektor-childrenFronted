import { AssetLoader } from "../../lib/AssetLoader";
import { DoLater } from "../../lib/DoLater";
import { AnimationRoot } from "../../lib/graphics/animation/AnimationRoot";
import { AnimData } from "../../lib/graphics/animation/AnimData";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { Signal } from "../../lib/Signal";
import { Tweener } from "../../lib/Tweener";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";
import { ProgressBar } from "../../ui/ProgressBar";
import { RndUtils } from "../../logiclib/utils";
import { AttackType } from "./battleTypes";

export class HealthBar extends ProgressBar {
    constructor(width: number, min = 0, max = 1, start?: number) {
        super(width, 20, min, max, start == null ? max : start);
        this.width = width;
    }
    // max: number = 0;
}

export type AnimCategory = "idle" | "attack" | "damage"| "death";

export class BattleCharacter extends ContainerBase {
    public character: AnimationRoot;
    public healthBar?: HealthBar;
    public powerBar?: HealthBar;

    public shadow: SimpleBitmap;

    public attackTargetNodeName = "head";
    public upperAttackNodeName = "staff_tip";
    public lowerAttackNodeName = "staff_bottom";

    protected animations = new Map<AnimCategory, string[]>;

    public isDefeated = false;
    public animationCompleted = new Signal();
    public attackStarted = new Signal();

    constructor(charData: AnimData, scale = 0.5, direction = 1, bitmapReplacementMap: {[s:string]: string;}={}) {
        super();

        this.character = new AnimationRoot();
        this.character.scale = scale;
        this.character.scale.x *= direction;
        this.character.fromJson(charData, true, bitmapReplacementMap);
        this.addChild(this.character);

        this.character.completed.add(() => {
            if(this.animationCompleted){
                this.animationCompleted.dispatch(this);
            }
        }, this);

        this.animations.set("idle", [charData.name])
        this.playIdleAnimation();

        this.shadow = new SimpleBitmap("shadow.psd");
        this.shadow.y = 0;
        this.shadow.anchor.y = 0.5;
        this.shadow.alpha = 0.7;
        this.addChildAt(this.shadow, 0);

        //App.instance.updateManager.updated.add(this.update, this, -1);
        this.updateShadow();
        //new DoLater(this, () => this.addHealthBar(health, healthBarScale), 0);
    }

    public updateShadow() {
        const bounds = this.character.getLocalBounds();
        this.shadow.x = bounds.x * this.character.scale.x;
        this.shadow.width = bounds.width * this.character.scale.x;

        this.setShadowPosition (0, 1.5);
    }

    public setShadowPosition(yPos: number, scaleY: number) {
        this.shadow.y = this.character.scale.y*yPos;
        this.shadow.scale.y = this.character.scale.y*scaleY;
    }

    public addHealthBar(value: number, scale: number) {
        if (scale == 0) return;
        const bounds = this.getLocalBounds();
        this.healthBar = new HealthBar(400, 0, 1, value); // health / healthBarScale,.. health
        this.healthBar.scale = 0.5;
        this.healthBar.position = { x: -this.healthBar.width * 0.5, y: bounds.y + - 10 };
        this.addChild(this.healthBar);
        // if (health == 0) {
        //     this.healthBar.visible = false;
        // }
    }

    set health(percentage: number) {
        new DoLater(this, () => {
            // console.log("setHealh", { percentage, hasHealthBar: !!this.healthBar, type: ObjectUtils.getClassName(this) });
            if (this.healthBar) {
                // if (force){
                //     this.healthBar.value = this.healthBar.max * percentage;
                // }else{
                    Tweener.addTween(this.healthBar, { time: 0.2, value: this.healthBar.max * percentage })
                // }
            }
        }, 0);
    }

    public addPowerBar(value: number, scale = 1) {
        if (scale == 0) return;
        const bounds = this.getLocalBounds();
        this.powerBar = new HealthBar(400, 0, 1, value); // health / healthBarScale,.. health
        this.powerBar.scale = 0.5;
        this.powerBar.position = { x: -this.powerBar.width * 0.5, y: bounds.y + - 10 };
        this.addChild(this.powerBar);
    }

    set power(fract0to1: number) {
        if (!this.powerBar) return;
        Tweener.addTween(this.powerBar, { time: 0.2, value: this.powerBar.max * fract0to1 })
    }

    protected addAnimation(type: AnimCategory, data: AnimData | string) {
        if (typeof data === "string") {
            data = AssetLoader.getAssetOrThrow(data).data as AnimData;
        }
        this.character.addTrack(data);
        const existing = this.animations.get(type);
        if (existing) {
            existing.push(data.name);
        } else {
            this.animations.set(type, [data.name]);
        }
    }
    protected getAnimations(type: AnimCategory) { return this.animations.get(type) || []; }
    protected getRandomAnimation(type: AnimCategory) {
        return RndUtils.randomItem(this.getAnimations(type));
    }

    public playAttackAnimation(attackType?: AttackType) {
        this.character.play(this.getRandomAnimation("attack"), false, 0.2);
        this.character.triggerActivated.addOnce(() => this.attackStarted?.dispatch());
    }
    public playIdleAnimation(keepPlaying = true) {
        this.character.play(this.getRandomAnimation("idle"), keepPlaying, 0.2);
    }
    public playDamageAnimation(attackType?: AttackType) {
        this.character.play(this.getRandomAnimation("damage"), false, 0.2);
    }
    public playDeathAnimation(attackType?: AttackType) {
        this.character.play(this.getRandomAnimation("death"), false, 0.2);
        if (this.healthBar) {
            this.healthBar.visible = false;
        }
        this.isDefeated = true;
        new DoLater(this, this.onDeathAnimationComplete, 0.4);
    }

    protected onDeathAnimationComplete() {
        Tweener.addTween(this.character, {
            time: 0.3, alpha: 0.001, onComplete: () => {
                console.log("onDeathAnimationComplete onComplete");
                this.animationCompleted?.dispatch(this);
                this.visible = false;
            }
        });
        this.shadow.visible = false;

        CloudEffect.addMulti(this);
    }

    stopAnimation() {
        this.character.stop();
    }

    get attackType(): AttackType { return AttackType.PROJECTILE; }
    get attackPower() { return 0.5; }
    get attackColor() { return RndUtils.randomItem(["green", "pink", "blue", "orange"]); }

    getTargetNode(attackType: AttackType) {
        return this.character.findNodeByName(this.attackTargetNodeName);
    }

    getAttackNode(attackType: AttackType) {
        return this.character.findNodeByName(this.upperAttackNodeName);
    }

    dispose() {
        //App.instance.updateManager.updated.remove(this.updateShadow, this);
        this.parent?.removeChild(this);
        DoLater.removeAllObjectFunctions(this);
        if (this.attackStarted) {
            this.attackStarted.dispose();
            // this.attackStarted = null;
        }
        if (this.animationCompleted) {
            this.animationCompleted.dispose();
            // this.animationCompleted = null;
        }
        // super.dispose();
    }
}
