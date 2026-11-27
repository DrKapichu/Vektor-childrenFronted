import { ObjectUtils } from "../../../logiclib/utils";
import { BattleCharacter } from "../battleCharacter";
import { CharacterModel } from "./CharacterModel";
import { ItemType } from "./ItemType";
import { ModifyImage } from "./ModifyImage";


export interface ICharacterPartModel {
    baseImage: string;
    serialize(): any;
    id: string;
    get type(): ItemType;
}

export interface ICharacterBodyPartModel extends ICharacterPartModel { }
export interface ICharacterAccessoryModel extends ICharacterPartModel {
    maxHp: number;
    hp: number;
}

export abstract class CharacterPartModelBase implements ICharacterPartModel {
    baseImage: string = "hat01.psd";
    id: string = "";
    _type: ItemType | null = null;
    get type() { 
        if (this._type == null) throw new Error("null Type"); 
        return this._type;
    }
    serialize(): any {
        return { _class: ObjectUtils.getClassName(this) };
    }
    viewModifiers: ICharacterViewModifier[] = [];
    modifyView(view: BattleCharacter, model: CharacterModel) {
        if (this.viewModifiers.length == 0 && this.type.defaultTargetNodes) {
            this.viewModifiers.push(new ModifyImage(this.baseImage, this.type.defaultTargetNodes));
        }
        this.viewModifiers.forEach(_ => _.modifyView(view, model));
    }
}

export interface ICharacterViewModifier {
    modifyView(view: BattleCharacter, model: CharacterModel): void;
}

export class CharacterAccessoryModelBase extends CharacterPartModelBase implements ICharacterAccessoryModel, ICharacterViewModifier {
    maxHp: number = 0;
    hp: number = 0;
}
export class CharacterBodyPartModelBase extends CharacterPartModelBase implements ICharacterBodyPartModel, ICharacterViewModifier {
    maxHp: number = 0;
    hp: number = 0;
}
