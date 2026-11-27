import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class HorseCharacter extends MonsterCharacterBase {
    public static get assets() { return MonsterCharacterBase.getAssetList("horse"); }
    constructor(scale = 0.5, direction = 1) {
        super("horse", scale, direction);
    }
    get attackType(): AttackType { return AttackType.FIRERAIN; }
}
