import { ServiceProvider } from "../../logiclib/serviceProvider";
import { ThemeManager } from "../../ThemeManager";
import { DialogBase } from "../../ui/DialogBase";
import { ItemType, ItemTypeShield, ItemTypeHat, ItemTypeStaff } from "../characters/hero/ItemType";
import { RaceWinDialog } from "../game/VektorProgVisRace";
import { VektorTheme } from "../VektorTheme";
import { CharacterCreateDialog } from "./CharacterCreateDialog";
import { StatsView, TrophyView } from "./StatsView";


export class CharacterModDialog extends CharacterCreateDialog {
    constructor(closeCallBack: (caller: DialogBase) => void) {
        super(closeCallBack);

        this.fixedWidth = 590;
        this.fixedHeight = 580;
    }

    preload() {
        this.assetsToLoad.push("achievements/achievements.json");
        this.assetsToLoad.push("effects/effectAssets.json");
        super.preload();
    }

    protected subAddContent() {
        const types = [
            { types: [ItemType.getType(ItemTypeShield)], x: -160, y: -130, arrowX: 130, arrowY: 48 },
            { types: [ItemType.getType(ItemTypeHat)], x: 190, y: -220, arrowX: -225, arrowY: -20 },
            { types: [ItemType.getType(ItemTypeStaff)], x: 190, y: -80, arrowX: -135, arrowY: -30 }
        ];
        // console.log("Mopdd", types);
        this.addPartSelectors(types);
    }

    protected addLowerInterface() {
        // console.log("userstats", ServiceProvider.instance.userData, ServiceProvider.instance.gamesInfo);
        const totalNumCompleted = ServiceProvider.instance.gamesInfo.history.map(o => o.numCompletedRuns || 0).concat([0]).reduce((p, c) => p + c);
        const trophyLimits = [25, 50, 75, 100, 125, 150, 175, 200];
        const trophies = trophyLimits.map(o => totalNumCompleted >= o).map(o => `achievement_gold${o}`);
        // nope - these are not the trophies you seek: const trophies = ServiceProvider.instance.userData.activatedTriggers.filter(o => o.indexOf("achievement_") == 0);
        const theme = <VektorTheme>ThemeManager.theme;
        const stars = theme.stars;
        const statsView = new StatsView();
        const stats = {
            stars: Math.floor(stars / RaceWinDialog.starMeterMaxValue),
            numGold: totalNumCompleted, //gold keys - was planets.map(o => o.numMedals >= 3).length,
            playerLevel: 1 // what was this..?
        };
        statsView.stats = stats;
        if (this.editorArea) {
            statsView.x = this.editorArea.width + 55;
            this.editorArea.addChild(statsView);
            const trophyView = new TrophyView();
            for (let i = trophies.length; i < 14; i++) {
                trophies.push("");
            }
            trophyView.trophies = trophies;
            trophyView.y = this.editorArea.getBounds().height + this.editorArea.y;
            this.content.addChild(trophyView);
        }
        super.addLowerInterface();
    }
}
