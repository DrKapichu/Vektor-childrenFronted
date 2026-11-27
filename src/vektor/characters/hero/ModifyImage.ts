import { Container } from "pixi.js";
import { BattleCharacter } from "../battleCharacter";
import { CharacterModel } from "./CharacterModel";
import { ModifyColor } from "./ModifyColor";
import { ICharacterViewModifier } from "./ICharacterPartModel";
import { SimpleBitmap } from "../../../lib/graphics/SimpleBitmap";
import { ObjectUtils } from "../../../logiclib/utils";



export class ModifyImage implements ICharacterViewModifier {
    //partNamesRx: string = "";
    //image: string = "";
    constructor(public image: string = "", public partNamesRx: string = "") {
    }

    static modifyViewS(view: BattleCharacter, partNamesRx: string | string[], image: string) {
        const found = ModifyColor.getDisplayObjects(partNamesRx, view);
        found.forEach(_ => {
            ModifyImage.modifyNodeS(<Container>_, image);
        });
    }
    static modifyNodeS(node: Container, image: string) {
        const tmp = <SimpleBitmap>node;
        if (tmp.textureName) {
            tmp.textureName = image;
        } else {
            if (node.children) {
                if (node.children.length == 1 && ObjectUtils.isOfType(node.children[0], SimpleBitmap)) {
                    (<SimpleBitmap>node.children[0]).textureName = image;
                }
            }
        }
    }
    modifyView(view: BattleCharacter, model: CharacterModel) {
        ModifyImage.modifyViewS(view, this.partNamesRx, this.image);
    }
}
