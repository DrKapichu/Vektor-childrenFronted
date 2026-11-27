import { AssetLoader } from "../../../lib/AssetLoader";
import { BattleCharacter } from "../battleCharacter";
import { AttackType } from "../battleTypes";


export class TargetCharacter extends BattleCharacter {
    public static get assets() {
        return [
            "monsters/targetAssets.json",
            { type: "data", path: "monsters/target_idle01.json", id: "target_idle01" },
            { type: "data", path: "monsters/target_damage01.json", id: "target_damage01" } //,
            //{type:"data", path:"assets/magical/monsters/gorilla_damage01.json", id:"gorilla_damage01"}
        ];
    }

    constructor(scale = 0.5, direction = 1) {
        super(AssetLoader.getAssetOrThrow("target_idle01").data, scale, direction);

        this.attackTargetNodeName = "head";
        this.upperAttackNodeName = "hand back";
        this.lowerAttackNodeName = "hand back";

        // idle animations
        this.character.addTrack(AssetLoader.getAssetOrThrow("target_idle01").data);
        this.character.play("target_idle01", true);

        this.addAnimation("attack", AssetLoader.getAssetOrThrow("target_idle01").data);
        this.addAnimation("damage", AssetLoader.getAssetOrThrow("target_damage01").data);
        this.addAnimation("death", AssetLoader.getAssetOrThrow("target_idle01").data);
    }

    public addHealthBar(health: number, healthBarScale: number) {
        super.addHealthBar(health, healthBarScale);
        if (this.healthBar) this.healthBar.y -= 40;
    }

    get attackType(): AttackType { return AttackType.SHOCKWAVE; }
}
