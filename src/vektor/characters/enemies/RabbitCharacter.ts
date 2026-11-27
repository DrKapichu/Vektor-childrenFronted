import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class RabbitCharacter extends MonsterCharacterBase {
    public static get assets() { return MonsterCharacterBase.getAssetList("rabbit"); }
    constructor(scale = 0.5, direction = 1) {
        super("rabbit", scale, direction);
    }
    get attackType(): AttackType { return AttackType.SHOCKWAVE; }
}
