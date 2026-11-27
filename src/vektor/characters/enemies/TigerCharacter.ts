import { AttackType } from "../battleTypes";
import { MonsterCharacterBase } from "./MonsterCharacterBase";


export class TigerCharacter extends MonsterCharacterBase {
    static get assets() { return MonsterCharacterBase.getAssetList("tiger"); }
    constructor(scale = 0.5, direction = 1) {
        super("tiger", scale, direction);
    }
    get attackType(): AttackType { return AttackType.FIRERAIN; }
}
