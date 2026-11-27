//TODO: modifiers creates a list of modifications to be performed instead of directly targetting the sprites
//this way we can do/undo the modifications from "outside"
//export interface ISpriteModification {
//    alpha?: number;
//    scale?: number;
//    color?: number;
//    colorXform?: PIXI.filters.ColorMatrixFilter;
//}

import { Instantiator } from "../../../logiclib/utils";

export abstract class ItemType {
    defaultTargetNodes: string = "";
    private static _instantiated: ItemType[] = [];
    static getType(constructor_: Function): ItemType {
        const found = ItemType._instantiated.filter(_ => (<Object>_).constructor == constructor_);
        if (found.length) {
            return found[0];
        }
        const obj = <ItemType>Instantiator.i.instantiate(constructor_);
        ItemType._instantiated.push(obj);
        return obj;
    }
}

export class ItemTypeHat extends ItemType {
    defaultTargetNodes: string = "hat01";
}
export class ItemTypeStaff extends ItemType {
    defaultTargetNodes: string = "staff01";
}
export class ItemTypeSuit extends ItemType {
    defaultTargetNodes: string = "arm_lower_back01|arm_lower_front01|arm_upper_back01|arm_upper_front01|body_lower01|body_upper01";
}

//export class ItemTypeTrousers extends ItemType { }
//export class ItemTypeJacket extends ItemType { }
export class ItemTypeShield extends ItemType {
    defaultTargetNodes: string = "shield01";
}

