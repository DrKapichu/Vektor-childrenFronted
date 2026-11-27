import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class GorillaCharacter extends MonsterCharacterBase {
    public static get assets() { return MonsterCharacterBase.getAssetList("gorilla"); }
    constructor(scale = 0.5, direction = 1) {
        super("gorilla", scale, direction);
        this.upperAttackNodeName = "hand back";
        this.lowerAttackNodeName = "hand back";
    }
    get attackType(): AttackType { return AttackType.SHOCKWAVE; }
}
