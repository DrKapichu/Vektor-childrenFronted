import { Point } from "pixi.js";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { ScreenBase } from "./ScreenBase";
import { IPhaseDefinition } from "../logiclib/nswagclient";
import { SignalX1, SignalX1Public } from "../logiclib/signals";
import { Theme, ThemeManager } from "../ThemeManager";
import { ApiWrapper } from "../logiclib/apiWrapper";
import { ArrayUtils } from "../logiclib/utils";
import { ThemeButton } from "./ThemeButton";
import { ServiceProvider } from "../logiclib/serviceProvider";
export type PlanetInfo = {
    nextGame: IPhaseDefinition; // = { title: "", progVisualizerData: {} };
    wasJustUnlocked?: boolean; // = false;
    numMedals?: number; // = 0;
    isUnlocked?: boolean; // = false;
    isCompleted?: boolean; // = false;
    unlockedTimestamp?: number; // = 0;
    visibleOnMenu?: boolean; // = true;
}

export type ArgStartGame = { id: string, data?: IPhaseDefinition };

export abstract class GameMenuBase extends ScreenBase {
    protected logoutButton?: BitmapButton;
    protected lockedInteraction = false;

    protected _startGame = new SignalX1<ArgStartGame>();
    onStartGame = new SignalX1Public(this._startGame);
    protected planetInfos: PlanetInfo[] = [];

    constructor(protected theme: Theme, protected api: ApiWrapper, protected showBackButton = false) {
        super();
    }

    abstract init(): void;

    async preload() {
        const availableAndHistory = await this.api.getGamesAvailableAndHistory();
        ServiceProvider.instance.gamesInfo = availableAndHistory;
        
        // const availableAndHistory = { 
        //     available: [
        //         { "whenUnlocked": 0, "autostart": false, "invisible":false,"id":"npals","title":"NPals","phases":[{"phase":null,"endCriteriaData":{"target":{"type":"CORRECT_TOTAL","value":11,"dynamicValue":null},"end":{"type":"TIME","value":90,"dynamicValue":null}},"levels":{"file":"file://Resources/NPals.csv"},"type":"PhaseTenPals","medalMode":null,"problemGeneratorData":null,"problemFactory":null,"levelManager":null,"stimuliType":"NPALS","settings":null,"progVisualizer":null,"progVisualizerData":null}]}
        //     ],
        //     history: [
        //         {"invisible": false, "id":"npals","isCompleted":true,"numCompletedRuns":4,"numTotalRuns":4,"whenUnlocked":1791196103514,"whenLastStart":1791196399380},{"id":"NVR_SO","isCompleted":true,"numCompletedRuns":3,"numTotalRuns":3,"whenUnlocked":1791196204871,"whenLastStart":1791196252092},{"id":"rotation","isCompleted":true,"numCompletedRuns":3,"numTotalRuns":3,"whenUnlocked":1791196286131,"whenLastStart":1791196362289}
        //     ]
        //  };

        
        if (availableAndHistory.available.length == 0) {
            console.warn("no games available");
        } else {
            const withAutoStart = availableAndHistory.available.filter(o => o.autostart == true && o.id != null);
            if (withAutoStart.length) {
                const game = withAutoStart[0];
                this.startGame(game.id!);
                return;
            }
        }

        const byId: {[key:string]: any} = {};
        for (const o of availableAndHistory.available) {
            if (!o.id) continue;
            byId[o.id] = o;
            o.whenUnlocked = Date.now();
        }
        for (const o of availableAndHistory.history) {
            if (!o.id || o.invisible == true) continue;
            const existing = byId[o.id];
            if (!existing)
                byId[o.id] = o
            else {
                if (o.isCompleted == true) {
                    o.id = `${o.id}_${o.whenLastStart}${o.whenUnlocked}`;
                    byId[o.id] = o;
                    // console.log("island set", o);
                } else {
                    byId[o.id] = { ...existing, ...o };
                    // console.log("island merge", o);
                }
            }
        }

        const all = Object.keys(byId)
            .map(key => byId[key])
            .sort((a, b) => a.whenUnlocked - b.whenUnlocked)
            // .filter(o => o.invisible !== false);

        // console.log("planetinfos", availableAndHistory.available, all)
        if (all.length) {
            this.planetInfos = all.map(game => {
                //const game = { type: "", id: o.id, title: o.title, progVisualizerData: {}, progVisualizer: "" };
                // !!game.invisible
                return { unlockedTimestamp: 0, isUnlocked: true, visibleOnMenu: true, // !game.isCompleted
                    isCompleted: game.isCompleted, nextGame: { type: "", ...game}, numMedals: game.numCompletedRuns };
            });
            // console.log("pis", this.planetInfos);
        }
        await super.preload();
    }

    // private fakePlanets() {
    //     const numCompleted = 10;
    //     const numUnlocked = 1;
    //     const numLocked = 7;
    //     this.planetInfos = ArrayUtils.range(0, (numCompleted + numUnlocked + numLocked)).map(i => {
    //         const game = { type: "", id: `${i}`, title: "", progVisualizerData: {}, progVisualizer: "" };
    //         return { unlockedTimestamp: i, isUnlocked: i < (numCompleted + numUnlocked), visibleOnMenu: true, isCompleted: i < numCompleted, nextGame: game };
    //     });
    // }

    protected loadComplete() {
        this.subLoadComplete();
        // if (App.instance.urlParameters.test && this.startTestByID(App.instance.urlParameters.test, true)) {
        //     return;
        // }
        // if (GameState.trainingSettings.customData && GameState.trainingSettings.customData.canLogout) {
        if (this.showBackButton) {
            // new DoLater(this, () => {
                this.logoutButton = new ThemeButton("logout", true);
                this.logoutButton.position = { x: 20, y: 20 }; //Settings.defaultBuffer
                this.logoutButton.clicked.add(() => {
                    console.log("logging out");
                    ServiceProvider.instance.apiWrapper.logout();
                    console.log("logged out");
                });
                this.addChild(this.logoutButton);
            // }, 1);
        }
    }
    protected abstract subLoadComplete(): void;

    protected isStartingTest = false;
    public resetStartLock() {
        this.isStartingTest = false;
    }
    protected startGame(id: string, data?: IPhaseDefinition) {
        if (this.isStartingTest) {
            return;
        }
        this.isStartingTest = true;
        this._startGame.dispatch({ id, data });
    }
}
