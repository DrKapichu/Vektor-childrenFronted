import { AssetLoader } from "../../../lib/AssetLoader";
import { Instantiator, RndUtils } from "../../../logiclib/utils";
import { EnemyCharacter } from "./EnemyCharacter";

export class MonsterDefinition {
    public size = 0.5;
    // public attackPower = 0.5;
    public health = 1;
    constructor(public type: Function) {}
}

export abstract class MonsterCharacterBase extends EnemyCharacter {
    static getAssetList(prefix: string) {
        return [
            "{prefix}Assets.json",
            "{prefix}PetAssets.json",
            "{prefix}_idle01.json",
            "{prefix}_attack01.json",
            "{prefix}_damage01.json",
            "pet_{prefix}_idle01.json"
        ].map(o => `monsters/${o.replace("{prefix}", prefix)}`);
    }
    private static getReplacedS(s: string, prefix: string) { return s.replace("{prefix}", prefix); }
    private getReplaced(s: string) { return s.replace("{prefix}", this.monsterType); }

    static create(def: MonsterDefinition) {
        const result = Instantiator.i.instantiate(def.type, def.size, -1) as MonsterCharacterBase;
        return result;
    }

    constructor(monsterType: string, scale = 0.5, direction = 1) {
        super(AssetLoader.getAssetOrThrow(MonsterCharacterBase.getReplacedS("{prefix}_idle01", monsterType)).data,
            scale, direction);
        this.monsterType = monsterType;

        this.character.addTrack(AssetLoader.getAssetOrThrow(this.getReplaced("{prefix}_idle01")).data);
        this.character.play(this.getReplaced("{prefix}_idle01"), true, 0, RndUtils.randomRange(.8, 1.2, true));

        this.addAnimation("attack", this.getReplaced("{prefix}_attack01"));
        this.addAnimation("damage", this.getReplaced("{prefix}_damage01"));
        this.addAnimation("death", this.getReplaced("{prefix}_damage01"));

        this.attackTargetNodeName = "head";
        this.upperAttackNodeName = "hand_front";
        this.lowerAttackNodeName = "hand_front";
    }
    public get attackPower(): number { return 0.5; }
    protected get cutieAnimationName(): string { return this.getReplaced("pet_{prefix}_idle01"); }
}
