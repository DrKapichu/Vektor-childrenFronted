import { AssetLoader } from "../../../lib/AssetLoader";
import { DoLater } from "../../../lib/DoLater";
import { AnimationRoot } from "../../../lib/graphics/animation/AnimationRoot";
import { AnimData } from "../../../lib/graphics/animation/AnimData";
import { Logger } from "../../../lib/Logger";
import { Tweener } from "../../../lib/Tweener";
import { CloudEffect } from "../../../ui/effects/ParticleExplosion";
import { BattleCharacter } from "../battleCharacter";
import { AttackType } from "../battleTypes";

export abstract class EnemyCharacter extends BattleCharacter {
    public monsterType: string = "";
    constructor(charData: AnimData, scale = 0.5, direction = 1, bitmapReplacementMap: { [s: string]: string; } = {}) {
        super(charData, scale, direction, bitmapReplacementMap);
    }
    protected onDeathAnimationComplete() {
        Tweener.addTween(this.character, {
            time: 0.3, alpha: 0.001, onComplete: () => {
                if (!this.animationCompleted) { // this.isDisposed || 
                    Logger.instance.warn("Enemy disposed before transform to cutie");
                } else {
                    this.animationCompleted.dispatch(this);
                    this.deathStabToCutie();
                }
            }
        });
        this.shadow.visible = false;

        CloudEffect.addMulti(this);
    }

    protected get cutieAnimationName(): string { return "target_idle01"; }

    protected deathStabToCutie() {
        // console.log(SceneGraph.debugTree(this.parent));
        let scale = 0.5;
        let direction = 1;
        if (this.character) {
            direction = this.character.scale.x > 0 ? 1 : -1; //this.character.scale.x

            scale = direction * this.character.scale.x;
            this.removeChild(this.character);
            this.character.dispose();
        }

        this.character = new AnimationRoot();
        this.character.scale = scale;
        this.character.scale.x *= direction;
        const charData = AssetLoader.getAssetOrThrow(this.cutieAnimationName).data as AnimData;
        this.character.fromJson(charData, true);
        this.addChild(this.character);

        this.shadow.visible = true;
        this.updateShadow();

        new DoLater(this, () => this.animationCompleted?.dispatch(this), 2.0);
    }

    public abstract get attackType(): AttackType;
    public abstract get attackPower(): number;
}
