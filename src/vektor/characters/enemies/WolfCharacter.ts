import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class WolfCharacter extends MonsterCharacterBase {
    static get assets() { return MonsterCharacterBase.getAssetList("wolf"); }
    constructor(scale = 0.5, direction = 1) {
        super("wolf", scale, direction);
        this.upperAttackNodeName = "wolf01_head.psd";
        this.lowerAttackNodeName = "wolf01_head.psd";
    }
    get attackType(): AttackType { return AttackType.PROJECTILE; }
}
