import { Container } from "pixi.js";
import { BattleCharacter } from "./battleCharacter";
import { AttackType } from "./battleTypes";
import { CharacterModelHero } from "./hero/CharacterModelHero";
import { CharacterModel } from "./hero/CharacterModel";
import { AssetDef, AssetLoader } from "../../lib/AssetLoader";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { RndUtils } from "../../logiclib/utils";
import { Flare } from "../Flare";
import { Tweener } from "../../lib/Tweener";


export class HeroCharacter extends BattleCharacter {
    public static get assets(): AssetDef[] {
        return [
            "hero/heroAssets.json",
            { type: "data", path: "hero/hero_attack01.json", id: "hero_attack01" },
            { type: "data", path: "hero/hero_attack02.json", id: "hero_attack02" },
            { type: "data", path: "hero/hero_attack03.json", id: "hero_attack03" },
            { type: "data", path: "hero/hero_attack04.json", id: "hero_attack04" },
            { type: "data", path: "hero/hero_attack05.json", id: "hero_attack05" },
            { type: "data", path: "hero/hero_damage01.json", id: "hero_damage01" },
            { type: "data", path: "hero/hero_death01.json", id: "hero_death01" },
            { type: "data", path: "hero/hero_idle01.json", id: "hero_idle01" },
            { type: "data", path: "hero/hero_happy01.json", id: "hero_happy01" }
        ];
    }

    private mouthHappy: SimpleBitmap;
    private mouthSad: SimpleBitmap;
    protected eyes: SimpleBitmap;

    constructor(scale = 0.5, direction = 1) { // health = 3, healthBarScale = 5, 
        super(AssetLoader.getAssetOrThrow("hero_idle01").data, scale, direction);

        this.attackTargetNodeName = "head";
        this.upperAttackNodeName = "staff_tip";
        this.lowerAttackNodeName = "staff_bottom";

        this.addAnimation("attack", "hero_attack01");
        this.addAnimation("attack", "hero_attack02");
        this.addAnimation("attack", "hero_attack03");
        this.addAnimation("attack", "hero_attack04");
        this.addAnimation("attack", "hero_attack05");
        this.addAnimation("damage", "hero_damage01");
        this.addAnimation("death", "hero_damage01");

        // add happy animation
        this.character.addTrack(AssetLoader.getAssetOrThrow("hero_happy01").data);

        const head = this.character.findNodeByName("head");
        if (head == null)
            throw new Error("Aaah");
        const headBmp = head.getChildAt(0) as Container;
        // if (headBmp instanceof ContainerChild)

        //Don't use hero settings here, only confuses the fact that they're set from characterModel.modifyView below
        this.eyes = new SimpleBitmap("eyes01.psd"); //"+this.heroSettings.faceType+"
        this.eyes.x = headBmp.x;
        this.eyes.y = headBmp.y;
        this.eyes.centerRegistrationPoint();
        head.addChildAt(this.eyes, 1);
        // App.instance.updateManager.updated.add(this.onUpdate, this);
        // add alternative mouths
        this.mouthHappy = new SimpleBitmap("mouth01_happy.psd");
        this.mouthHappy.x = headBmp.x;
        this.mouthHappy.y = headBmp.y;
        this.mouthHappy.centerRegistrationPoint();
        head.addChild(this.mouthHappy);

        this.mouthSad = new SimpleBitmap("mouth01_sad.psd"); //"+this.heroSettings.faceType+"
        this.mouthSad.centerRegistrationPoint();
        this.mouthSad.x = headBmp.x;
        this.mouthSad.y = headBmp.y;
        head.addChild(this.mouthSad);
        this.showHappyMouth(999999999);

        const hair = new SimpleBitmap("hair01.psd"); //"+this.heroSettings.hairType+"
        hair.label = "hair01";
        hair.centerRegistrationPoint();
        hair.x = headBmp.x;
        hair.y = headBmp.y;
        head.addChildAt(hair, 1);

        //TODO: TEMPORARY!
        this.characterModel = new CharacterModelHero();
        this.characterModel.modifyView(this);
    }
    protected characterModel: CharacterModel;

    protected eyeUpdateCounter = 0;
    protected mouthUpdateCounter = 0;
    
    public update(deltaTime: number) {
        this.eyeUpdateCounter -= deltaTime;
        if (this.eyeUpdateCounter < 0) {
            this.eyes.visible = !this.eyes.visible;
            if (this.eyes.visible) {
                this.eyeUpdateCounter = RndUtils.randomRange(90, 120);
            } else {
                this.eyeUpdateCounter = RndUtils.randomRange(2000, 4000);
            }
        }

        this.mouthUpdateCounter -= deltaTime;
        if (this.mouthUpdateCounter < 0) {
            this.showNormalMouth(9999);
        }
    }

    public blinkEyes(milliSeconds: number) {
        this.eyes.visible = true;
        this.eyeUpdateCounter = milliSeconds;
    }

    public showHappyMouth(milliSeconds: number) {
        this.mouthHappy.visible = true;
        this.mouthSad.visible = false;
        this.mouthUpdateCounter = milliSeconds;
    }

    public showNormalMouth(milliSeconds: number) {
        this.mouthHappy.visible = false;
        this.mouthSad.visible = false;
        this.mouthUpdateCounter = milliSeconds;
    }

    public showSadMouth(milliSeconds: number) {
        this.mouthHappy.visible = false;
        this.mouthSad.visible = true;
        this.mouthUpdateCounter = milliSeconds;
    }

    public playAttackAnimation(attackType: AttackType = AttackType.ELECTRIC) {
        let heroAnimationName: string = "";
        switch (attackType) {
            case AttackType.ELECTRIC:
            case AttackType.STREAM:
                heroAnimationName = RndUtils.randomItem(["hero_attack01", "hero_attack04"]);
                break;
            case AttackType.PROJECTILE:
                heroAnimationName = "hero_attack05";
                break;
            case AttackType.SHOCKWAVE:
            case AttackType.FIRERAIN:
            default:
                heroAnimationName = RndUtils.randomItem(["hero_attack02", "hero_attack03"]);
                break;
        }
        this.character.play(heroAnimationName, false, 0.2);
        this.blinkEyes(200);

        this.character.triggerActivated.addOnce(() => {
            this.attackStarted?.dispatch();
            this.blinkEyes(200);
        });
    }

    public playHappyAnimation() {
        this.character.play("hero_happy01", false, 0.2);
        this.blinkEyes(200);
    }

    public playDamageAnimation(attackType: AttackType) {
        this.character.play(this.getRandomAnimation("damage"), false, 0.2);
        this.blinkEyes(300);
        this.showSadMouth(4000);
    }

    public playDeathAnimation(attackType: AttackType) {
        super.playDeathAnimation(attackType);
        this.blinkEyes(300);
        this.showSadMouth(9000);
    }

    public chargeStaff() {
        return new Promise<void>((res) => {
            const flare = new Flare(80, this.attackColor);
            const container = this.getAttackNode(AttackType.PROJECTILE);
            if (container == null)
                return;
            container.addChild(flare);

            const startDelay = 0.3;
            const showDuration = 0.6;
            const fadeDuration = 0.7;
            container.alpha = 1;
            flare.alpha = 0;
            flare.scale.x = 1.6;
            flare.scale.y = 1.6;
            Tweener.addTween(flare.scale, { delay: startDelay, time: showDuration + fadeDuration, x: 3, y: 3 });
            Tweener.addTween(flare, { delay: startDelay, time: showDuration + fadeDuration, rotation: 1 });
            Tweener.addTween(flare, { delay: startDelay, time: showDuration, alpha: 1 });
            Tweener.addTween(container, {
                delay: startDelay + showDuration, time: showDuration, alpha: 0, onComplete: () => {
                    if (flare.parent && container) {
                        container.removeChild(flare);
                    }
                    res();
                }
            });
        });
    }

    // protected onDeathAnimationComplete (){
    // }
    public get attackType(): AttackType {
        const staff = (<CharacterModelHero>this.characterModel).staff;
        return staff ? staff.attackType : AttackType.SHOCKWAVE;
    }

    public get attackPower(): number {
        const staff = (<CharacterModelHero>this.characterModel).staff;
        return staff ? staff.attackPower : 0;
    }

    public get attackColor(): string {
        switch (this.attackType) {
            case AttackType.SHOCKWAVE:
                return 'orange';
            case AttackType.FIRERAIN:
                return 'orange';
            case AttackType.PROJECTILE:
                return 'green';
            case AttackType.ELECTRIC:
                return 'blue';
            case AttackType.STREAM:
                return 'pink';
            default:
                return 'green';
        }
    }

    public getAttackNode(attackType: AttackType) {
        switch (attackType) {
            case AttackType.SHOCKWAVE:
            case AttackType.FIRERAIN:
                return this.character.findNodeByName(this.lowerAttackNodeName);
            case AttackType.PROJECTILE:
            case AttackType.ELECTRIC:
            case AttackType.STREAM:
            default:
                return this.character.findNodeByName(this.upperAttackNodeName);
        }
    }
}
