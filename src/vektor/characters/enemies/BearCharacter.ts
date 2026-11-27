import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";

export class BearCharacter extends MonsterCharacterBase {
    static get assets() { return MonsterCharacterBase.getAssetList("bear")}

    constructor(scale = 0.5, direction = 1) {
        super("bear", scale, direction);
        this.setShadowPosition(-5, 1.85);
    }
    get attackType(): AttackType { return AttackType.STREAM; }
}
