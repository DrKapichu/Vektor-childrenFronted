import { Rectangle } from "pixi.js";
import { VektorBattleProgVis } from "./game/VektorBattleProgVis";
import { VektorProgVisBase } from "./game/VektorProgVisBase";
import { ButtonConfig, Theme } from "../ThemeManager";
import { AssetDef } from "../lib/AssetLoader";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { ProgressBar } from "../ui/ProgressBar";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { ThemeButton } from "../ui/ThemeButton";
import { VektorProgVisRace } from "./game/VektorProgVisRace";

export interface PetData {
    currentlySelectedPet: number; // index in unlockedPets
    unlockedPets: string[];
}
interface BattleData {
    availableMonster: string[];
    defeatedMonster: {[key: string]: number};
}

export class VektorTheme implements Theme {
    createProgressBar(width?: number, height?: number, min?: number, max?: number, startValue?: number): ProgressBar {
        return new ProgressBar(width, height, min || 0, max || 100, startValue,
            "magic_progressbar.psd", new Rectangle(9, 10, 6, 7),
            "magic_inset_progress_background.psd", new Rectangle(9, 10, 13, 7), 2, 0, 2);
    }
    createButton(textOrTextId: string, config?: ButtonConfig): BitmapButton {
        return new ThemeButton(textOrTextId, config?.disableAfterClick, config?.size);
    }

    get assets() { 
        return [
            ["effects/effectAssets.json"],
            ["ui/buttons.json"],
            ["ui/magicalUIAssets.json"],
            ["exercises/tenpals/tenpals.json"]
        ].flat();
    }
    getFontsToLoad() {
        return [
            { alias: 'OswaldRegular', src: 'fonts/Oswald/Oswald-Light.ttf' },
            { alias: 'OswaldBold', src: 'fonts/Oswald/Oswald-Regular.ttf' },
        ];
    }

    getHalfScreenProgressVisualizer() { return VektorBattleProgVis; };
    getFullScreenProgressVisualizer() { return VektorProgVisBase; };
    getAssessmentProgressVisualizer() { return VektorProgVisRace; }

    get stageSize() { return { x: 1024, y: 768 }; }
    get showMapButton() { return false; }
    
    currentEnvironment?: string;

    getPetsAssetListByName(name: string): AssetDef[] {
        return [
            `monsters/${name}PetAssets.json`,
            { type: "data", path: `monsters/pet_${name}_idle01.json`, id: `pet_${name}_idle01` }
        ];
    }

    get currentPetName() {
        const list = this.unlockedPets;
        if (list.length > 0) {
            return list[this.data.petData.currentlySelectedPet];
        }
        return "";
    }
    set currentPetName(value: string) {
        const newIndex = this.unlockedPets.indexOf(value);
        console.log("unlockedPets", this.unlockedPets, value, newIndex);
        if (newIndex != this.data.petData.currentlySelectedPet) {
            ServiceProvider.instance.apiWrapper.patchUserData({ metaphorData: { petData: { currentlySelectedPet: newIndex } }});
        }
        this.data.petData.currentlySelectedPet = newIndex;
    }

    get unlockedPets() { 
        if (this.data.petData?.unlockedPets && this.data.petData?.unlockedPets.length > 0) {
            return this.data.petData.unlockedPets;
        }
        return [];
    }
    get unlockedMonsterTypes() { return this.data.battleData.availableMonster; }

    private data: { battleData: BattleData, petData: PetData } = {
        battleData: { availableMonster: [], defeatedMonster: {} },
        petData: { currentlySelectedPet: 0, unlockedPets: []}
    };

    load(data?: any) {
        this.data = data;
        this.data.petData.currentlySelectedPet = -1;
    }

    get dialogConfig() {
        return {
            backgroundName: "magicalDialogBg.psd",
            backgroundScale9Rect: new Rectangle(100, 100, 1, 1),
            backgroundScale: 2,
            buffer: 10
        }
    }

    private _stars = 0; // TODO: save in state
    private _starsInEscrow = 0;
    get stars() {
        if (this._stars == 0) {
            // Maybe we could use this? ServiceProvider.instance.gamesInfo.history.map(o => o.numCorrectTrials)
        }
         return this._stars;
    }

    addEscrowStars(value: number) {
        this._starsInEscrow += value;
    }
    addStarsFromEscrow() {
        this._stars += this._starsInEscrow;
        this._starsInEscrow = 0;
    }
}
