import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class BullCharacter extends MonsterCharacterBase {
    public static get assets() { return MonsterCharacterBase.getAssetList("bull"); }
    constructor(scale = 0.5, direction = 1) {
        super("bull", scale, direction);
        this.upperAttackNodeName = "head";
        this.lowerAttackNodeName = "head";
    }
    get attackType(): AttackType { return AttackType.STREAM; }
}
