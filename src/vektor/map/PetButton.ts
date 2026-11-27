import { Point } from "pixi.js";
import { AssetLoader } from "../../lib/AssetLoader";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { Signal } from "../../lib/Signal";
import { ThemeManager } from "../../ThemeManager";
import { BattleCharacter } from "../characters/battleCharacter";
import { VektorTheme } from "../VektorTheme";

export class PetButton extends ContainerBase {
    clicked = new Signal();

    constructor() {
        super();
        const theme = ThemeManager.theme as VektorTheme;

        const bgScale = 2;
        const background = new Sprite9(
            theme.dialogConfig.backgroundName,
            new Point(135 * bgScale, 125 * bgScale),
            theme.dialogConfig.backgroundScale9Rect
        );
        background.scale = 1 / bgScale;
        background.position = { x: -62, y: -115 };
        this.addChild(background);

        const currentPetName = theme.currentPetName;
        if (currentPetName) {
            const assetName = `pet_${currentPetName}_idle01`;
            const characterData = AssetLoader.getAssetOrThrow(assetName).data;
            const pet = new BattleCharacter(characterData, 0.5, -1);
            pet.position = { x: 10, y: -20 };
            this.addChild(pet);
            pet.stopAnimation();
        }

        const clickCompontent = new ClickableBehavior(this, this);
        clickCompontent.clicked.add(() => this.clicked.dispatch());
    }
}
