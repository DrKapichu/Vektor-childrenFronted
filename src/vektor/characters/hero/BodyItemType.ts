import { SimpleBitmap } from "../../../lib/graphics/SimpleBitmap";
import { BattleCharacter } from "../battleCharacter";
import { CharacterModel } from "./CharacterModel";
import { CharacterBodyPartModelBase } from "./ICharacterPartModel";
import { ItemType } from "./ItemType";
import { ModifyImage } from "./ModifyImage";

//TODO: Skin/Eyes/HeadShape (also HairColor/HairType) go together for figuring out correct resources for head/eyes/mouth images and animations


export abstract class BodyItemType extends ItemType {
}

export class BodyPartTypeSkin extends BodyItemType {
    defaultTargetNodes: string = "head01";
}
export class BodyPartTypeHair extends BodyItemType {
    defaultTargetNodes: string = "hair01";
}
export class BodyPartTypeEyes extends BodyItemType {
    defaultTargetNodes: string = "head01";
}

export class Skin extends CharacterBodyPartModelBase {
    _type = ItemType.getType(BodyPartTypeSkin);
    modifyView(view: BattleCharacter, model: CharacterModel) {
        super.modifyView(view, model);
        const xx = /\d+/.exec(this.baseImage);
        if (xx == null || xx.length == 0) {
            return;
        }
        const infix = xx[0];
        ModifyImage.modifyViewS(view, "neck01", `neck${infix}.psd`);
        if ((<any>view).mouthHappy) {
            (<SimpleBitmap>(<any>view).mouthHappy).textureName = `mouth${infix}_happy.psd`;
        }
        if ((<any>view).mouthSad) {
            (<SimpleBitmap>(<any>view).mouthSad).textureName = `mouth${infix}_sad.psd`;
        }
        if ((<any>view).eyes) {
            (<SimpleBitmap>(<any>view).eyes).textureName = `eyes${infix}.psd`;
        }
    }
}

export class Eyes extends CharacterBodyPartModelBase {
    _type = ItemType.getType(BodyPartTypeEyes);
}

export class Hair extends CharacterBodyPartModelBase {
    _type = ItemType.getType(BodyPartTypeHair);
}
