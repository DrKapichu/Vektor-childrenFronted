export class AttackType {
    public static ELECTRIC = <AttackType>(<any>0);
    public static PROJECTILE = <AttackType>(<any>1);
    public static STREAM = <AttackType>(<any>2);
    public static SHOCKWAVE = <AttackType>(<any>3);
    public static FIRERAIN = <AttackType>(<any>4);
}

export interface IDefense {
    absorbHp: number;
    deflectChance: number;
}
export interface IAttack {
    //dealHp: number;
    criticalChance: number;
    attackType: AttackType; // = AttackType.ELECTRIC;
    attackPower: number; // = 0.1;
}
