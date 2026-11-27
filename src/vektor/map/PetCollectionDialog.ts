import { App } from "../../App";
import { AssetLoader } from "../../lib/AssetLoader";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { HList } from "../../lib/graphics/ui/HList";
import { InsetFrame } from "../../lib/graphics/ui/InsetFrame";
import { VList } from "../../lib/graphics/ui/VList";
import { VSpace } from "../../lib/graphics/ui/VSpace";
import { ServiceProvider } from "../../logiclib/serviceProvider";
import { ThemeManager } from "../../ThemeManager";
import { DialogBase } from "../../ui/DialogBase";
import { ThemeButton } from "../../ui/ThemeButton";
import { ButtonOrnaments } from "../ButtonOrnaments";
import { BattleCharacter } from "../characters/battleCharacter";
import { VektorTheme } from "../VektorTheme";


// export class PetCollectionDialogX extends ContainerBase {
//     constructor(private closeCallBack?: Function) {
//         super();
//     }
// }

export class PetCollectionDialog extends DialogBase {
    private petContainers: ContainerBase[] = [];
    private selectedFrame?: InsetFrame;

    private closeButton?: ThemeButton;
    private currentIndex = -1;

    constructor(private closeCallBack?: Function){
        super();
    }

    private get theme() { return ThemeManager.theme as VektorTheme; }
    public preload(){
        this.assetsToLoad.push("assets/magical/ui/magicalUIAssets.json");

        this.assetsToLoad = this.assetsToLoad.concat(
            this.theme.unlockedMonsterTypes.map(petName => this.theme.getPetsAssetListByName(petName)).flat()
        );
        super.preload();
    }

    protected addContent() {
        this.content.align = "MIN";
        const maxWidth: number = Math.min(App.instance.rendererManager.stageWidth * 0.7, 600);

        const petContainer = new VList(20);
        this.content.addChild(petContainer);
        let petRow = new HList(20);
        petContainer.addChild(petRow);

        this.theme.unlockedMonsterTypes.forEach((name, i) => {
            if (i == 2 || i == 5) {
                petRow = new HList(20);
                petContainer.addChild(petRow);
            }
            const characterFrame = new InsetFrame(135, 115);
            // characterFrame.getChildAt(0).alpha=0;
            petRow.addChild(characterFrame);

            this.petContainers.push(characterFrame);

            const assetName = `pet_${name}_idle01`;
            const characterData = AssetLoader.getAssetOrThrow(assetName).data;
            const pet = new BattleCharacter(characterData, 0.5, 1);
            pet.position = { x: characterFrame.width * 0.45, y:characterFrame.height * 0.9 };
            pet.label = name;
            characterFrame.addChild(pet);
            pet.stopAnimation();

            if (this.theme.unlockedPets.indexOf(name) != -1) {
                const clickBehavior = new ClickableBehavior(characterFrame, characterFrame);
                clickBehavior.clicked.add(() => this.selectPet(i), this);
            } else {
                pet.tint = 0x000;
            }
        });

        petContainer.align = "CENTER";

        this.selectedFrame = new InsetFrame(135, 115, true);
        if (this.theme.currentPetName)
            this.selectPet(this.theme.unlockedMonsterTypes.map(o => o.toLowerCase()).indexOf(this.theme.currentPetName));
        
        this.content.addChild(new VSpace(10));

        this.closeButton = new ThemeButton("done", true);
        this.closeButton.clicked.add(this.onClose, this);
        this.content.addChild(this.closeButton);
        this.closeButton.x = this.content.width * 0.5 - this.closeButton.width * 0.5;
    }

    public selectPet(index: number) {
        if (index == -1)
            return;
        if (index == this.currentIndex) {
            this.petContainers[this.currentIndex].removeChildAt(1);
            this.currentIndex = -1;
            this.theme.currentPetName = "";
        } else {
            this.currentIndex = index;
            if (this.selectedFrame)
                this.petContainers[index].addChildAt(this.selectedFrame, 1);

            const pet = <BattleCharacter>this.petContainers[index].getChildAt(2);
            pet.playIdleAnimation(false);
            this.theme.currentPetName = pet.label;
        }
    }

    public addBackground() {
        super.addBackground();
        if (this.closeButton) ButtonOrnaments.apply(this.closeButton);
    }

    private onClose(){
        this.closeCallBack && this.closeCallBack(this);
        // TODO: GameState.saveState();
        this.hide();
    }
}
