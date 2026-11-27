import { ObjectUtils } from "../../../logiclib/utils";
import { BattleCharacter } from "../battleCharacter";
import { BodyItemType } from "./BodyItemType";
import { CharacterSlot } from "./CharacterModelHero";
import { ICharacterPartModel, CharacterBodyPartModelBase, ICharacterViewModifier } from "./ICharacterPartModel";


export class CharacterModel {
    inventory: ICharacterPartModel[] = [];
    equipped: ICharacterPartModel[] = [];

    equipSlots: CharacterSlot[] = [];
    bodyParameters: CharacterBodyPartModelBase[] = [];
    //TODO:
    //slotsInventory - max quantity
    //slotsEquip
    pickup(item: ICharacterPartModel) {
        this.inventory.push(item);
    }
    drop(item: ICharacterPartModel) {
        const index = this.inventory.indexOf(item);
        if (index >= 0) {
            this.inventory.splice(index, 1);
        }
    }
    changeBodyPart(item: ICharacterPartModel) {
        const existing = this.bodyParameters.findIndex(_ => _.type == item.type);
        if (existing >= 0) {
            this.bodyParameters.splice(existing, 1);
        }
        this.bodyParameters.push(<CharacterBodyPartModelBase>item);
    }
    equip(item: ICharacterPartModel) {
        if (ObjectUtils.isOfType(item.type, BodyItemType)) {
            this.changeBodyPart(item);
        } else {
            //If we already have one of this type, put it into inventory first:
            const ofSameType = this.equipped.find(_ => (<Object>_.type).constructor == (<Object>item.type).constructor);
            if (ofSameType) {
                this.unequip(ofSameType);
            }
            this.equipped.push(item);
        }
    }
    unequip(item: ICharacterPartModel) {
        const index = this.equipped.indexOf(item);
        if (index >= 0) {
            this.inventory.push(item);
            this.equipped.splice(index, 1);
        }
    }

    getItemsByType(type: Function, equippedOtherwiseOwned: boolean = true): ICharacterPartModel[] {
        const result = this.equipped.filter(_ => ObjectUtils.isOfType(_, type));
        if (result.length == 0 && !equippedOtherwiseOwned) {
            return this.inventory.filter(_ => ObjectUtils.isOfType(_, type));
        }
        return result;
    }
    getItemByType(type: Function, equippedOtherwiseOwned: boolean = true): ICharacterPartModel | null {
        const arr = this.getItemsByType(type, equippedOtherwiseOwned);
        return arr.length ? arr[0] : null;
    }
    getItemById(id: string): ICharacterPartModel | null {
        let result = this.equipped.filter(_ => _.id == id);
        if (result.length == 0) { // && !equippedOtherwiseOwned) {
            result = this.inventory.filter(_ => _.id == id);
        }
        return result.length ? result[0] : null;
    }
    serialize(): any {
        return this.inventory.map(_ => _.serialize());
    }

    modifyView(view: BattleCharacter) {
        //TODO: first "reset" view
        this.bodyParameters.forEach(_ => {
            const tmpVM = <ICharacterViewModifier><any>_;
            if (tmpVM.modifyView) {
                tmpVM.modifyView(view, this);
            }
        });
        this.equipped.forEach(_ => {
            const tmpVM = <ICharacterViewModifier><any>_;
            if (tmpVM.modifyView) {
                tmpVM.modifyView(view, this);
            }
        });
    }
}
