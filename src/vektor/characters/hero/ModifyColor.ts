import { Container } from "pixi.js";
import { BattleCharacter } from "../battleCharacter";
import { CharacterModel } from "./CharacterModel";
import { ICharacterViewModifier } from "./ICharacterPartModel";
import { SceneGraph } from "../../../lib/graphics/SceneGraph";

export class ModifyColor implements ICharacterViewModifier {
    partNames: string[] = [];
    partNamesRx: string = "";
    alpha: number = 1;

    static getDisplayObjects(partNames: string | string[], parent: Container) {
        let rxStr = partNames;
        if (rxStr.constructor == Array) {
            rxStr = (<string[]>partNames).join("|").replace(".", "\\."); //.map(_ => _).join("");
        }
        if (rxStr) {
            return SceneGraph.getDescendantsByName(parent, new RegExp(<string>rxStr));
        }
        return [];
    }
    modifyView(view: BattleCharacter, model: CharacterModel) {
        const found = ModifyColor.getDisplayObjects(this.partNamesRx || this.partNames, view);
        found.forEach(_ => {
            _.alpha = this.alpha;
        });
    }
}
