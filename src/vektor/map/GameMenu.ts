import { Container, ContainerChild, Point, Rectangle } from "pixi.js";
import { DoLater } from "../../lib/DoLater";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { Tweener } from "../../lib/Tweener";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { Instantiator, RandomSeed, ObjectUtils, ArrayUtils, RndUtils } from "../../logiclib/utils";
import { Theme, ThemeManager } from "../../ThemeManager";
import { Settings } from "../../Settings";
import { HeroCharacterButton } from "./HeroCharacterButton";
import { PetCollectionDialog } from "./PetCollectionDialog";
import { PetButton } from "./PetButton";
import { CharacterModDialog } from "./CharacterModDialog";
import { CharacterCreateDialog } from "./CharacterCreateDialog";
import { ProgressBar } from "../../ui/ProgressBar";
import { GameIsland } from "./GameIsland";
import { App } from "../../App";
import { IPhaseDefinition } from "../../logiclib/nswagclient";
import { VektorTheme } from "../VektorTheme";
import { HeroCharacter } from "../characters/HeroCharacter";
import { GorillaCharacter } from "../characters/enemies/GorillaCharacter";
import { BearCharacter } from "../characters/enemies/BearCharacter";
import { WolfCharacter } from "../characters/enemies/WolfCharacter";
import { TigerCharacter } from "../characters/enemies/TigerCharacter";
import { HorseCharacter } from "../characters/enemies/HorseCharacter";
import { BullCharacter } from "../characters/enemies/BullCharacter";
import { RabbitCharacter } from "../characters/enemies/RabbitCharacter";
import { ApiWrapper } from "../../logiclib/apiWrapper";
import { GameMenuBase, PlanetInfo } from "../../ui/GameMenuBase";
import { ServiceProvider } from "../../logiclib/serviceProvider";


export class GameMenu extends GameMenuBase {
    static useHorizontal: boolean = true;
    private static lastLocation = new Point(0, 0);

    private background?: Container;

    private charButton?: HeroCharacterButton;
    private petButton?: PetButton;

    private progressBar?: ProgressBar;

    private screens: ContainerBase[] = [];
    private islandsPerScreen: number = 8;

    private appSize = new Point(App.instance.rendererManager.stageWidth, App.instance.rendererManager.stageHeight);

    private sortedIslands: PlanetInfo[] = [];
    private paths = [
        [{ x: 0.03, y: 0.4 }, { x: 0.19, y: 0.0 }, { x: 0.3, y: 0.85 }, { x: 0.4, y: 0.2 }, { x: 0.55, y: 0.95 }, { x: 0.65, y: 0.1 }, { x: 0.85, y: 0.68 }, { x: 0.95, y: 0.1 }],
        [{ x: 0.05, y: 0.1 }, { x: 0.15, y: 0.68 }, { x: 0.35, y: 0.1 }, { x: 0.45, y: 0.75 }, { x: 0.6, y: 0.2 }, { x: 0.7, y: 0.95 }, { x: 0.81, y: 0.0 }, { x: 0.97, y: 0.4 }],
        [{ x: 0, y: 0.1 }, { x: 0.14, y: 0.7 }, { x: 0.28, y: 0.2 }, { x: 0.43, y: 0.7 }, { x: 0.57, y: 0.1 }, { x: 0.77, y: 0.95 }, { x: 0.86, y: 0.3 }, { x: 1, y: 0.7 }],
    ];

    constructor(theme: Theme, api: ApiWrapper, showBackButton: boolean) {
        super(theme, api, showBackButton);
    }

    private get vektorTheme(): VektorTheme { return <VektorTheme>this.theme; }

    init() {
        this.assetsToLoad = [
            "ui/buttons.json",
            "map/mapAssets.json",
        ]
            .concat(this.theme.assets)
            .concat(<any[]>HeroCharacter.assets);

        const currentPetName = this.vektorTheme.currentPetName;
        if (currentPetName) {
            this.assetsToLoad = this.assetsToLoad.concat(this.vektorTheme.getPetsAssetListByName(currentPetName));
        }
    }

    protected subLoadComplete() {
        //TODO: TriggerManager.instance.checkTriggersAndActivate(TriggerTimeType.MAP, "UnlockMonsterTypeTriggerAction");
        const structure = {
            background: {
                _: { textureName: "island_bg2.psd", height: this.appSize.y, width: this.appSize.x }
            },
        };
        // SoundManager.instance.playBackground("A_Music_Map_Background");
        SceneGraph.instantiateSceneGraph(structure, this);
        this.background = <Container>this.getChildByName("background");

        this.setupIslands();

        this.background.interactive = true;
        const dragBehavior = new DraggableBehavior(this, this.background);
        dragBehavior.updatePosition = false;
        let scrollTotal = 0;
        let startTime = 0;
        dragBehavior.dragStarted.add(() => {
            Tweener.removeTweens(this);
            scrollTotal = 0;
            startTime = Date.now();
        }, this);

        dragBehavior.dragMoved.add(args => {
            scrollTotal += args.delta.x;
            this.setScrollPosX(this.scrollPosX + args.delta.x);
        }, this);

        dragBehavior.dragEnded.add(args => {
            // console.log("dragend", d);
            const dragTime = Date.now() - startTime;
            if (dragTime < 400 && scrollTotal * scrollTotal < 2500) {
                const closest = { item: <ContainerChild | null>null, distance: Number.MAX_VALUE };
                this.screens[1].children.forEach(element => {
                    const offs = args.e.getLocalPosition(element);
                    const distance = offs.x * offs.x + offs.y * offs.y;
                    if (distance < closest.distance) {
                        closest.item = element;
                        closest.distance = distance;
                    }
                });
                if (closest.distance < 5000)
                    (<GameIsland>closest.item).emulateClick();
            }
            else {
                const velocity = 1000 * (scrollTotal / this.appSize.x) / dragTime;
                const scrolledNumScreens = Math.abs(scrollTotal / this.appSize.x);
                if (scrolledNumScreens > 0.5 || (Math.abs(velocity) > 0.3 && scrolledNumScreens > 0.1)) {
                    this.changeScreen(this._lastScreenIndex + (scrollTotal > 0 ? -1 : 1));
                }
            }
            this.resetScreenPosition();
        });

        this.showTriggeredActions();
        this.setScrollPosX(0);
    }

    private screenWidthFactor = 1.5;
    private scrollPosX = 0;
    public setScrollPosX(value: number) {
        const cullMargin = 100;
        const leftTop = this.toGlobal(new Point(-cullMargin, -cullMargin));
        const rightBottom = this.toGlobal(new Point(this.appSize.x + cullMargin, this.appSize.y + cullMargin));
        this.scrollPosX = value;
        this.screens.forEach((o, screenIndex) => {
            //o.x = this.scrollPosX + (i - 1) * Settings.appWidth* 0.7;
            o.children.forEach(child => {
                //var rct = child.getBounds();
                //child.visible = rct.x < Settings.appWidth && rct.x + rct.width > 0;
                (<GameIsland>child).setScrollPosX(this.scrollPosX + (screenIndex - 1) * this.appSize.x * this.screenWidthFactor);
                const ptGlobal = child.toGlobal(new Point(0, 0));
                child.visible = ptGlobal.x > leftTop.x && ptGlobal.x < rightBottom.x;
            });
        });
    }

    private showTriggeredActions() {
        // TODO:
        // TriggerManager.instance.checkTriggersAndActivate(TriggerTimeType.MAP, "ALL", () => {
        //     if (!GameState.userData || !(<any>GameState.userData).inventory) {
        //         this.addChild(this.openCharacterDialog(CharacterCreateDialog, () => this.addHeroButton()));
        //     } else {
        //         this.addHeroButton();
        //     }
        //     this.addProgressMeter();
        // });
        this.addProgressMeter();
        this.addHeroButton();
    }

    private characterDialog?: CharacterCreateDialog;

    private removeHeroButton() {
        if (this.charButton) { this.charButton.dispose(); }
        if (this.petButton) { this.petButton.dispose(); }
    }

    private addHeroButton() {
        if (this.isDisposed) { return; }

        this.removeHeroButton();
        this.charButton = new HeroCharacterButton();
        this.charButton.x = -120;
        this.charButton.y = this.appSize.y - 30;
        this.charButton.clicked.add(() => {
            this.removeHeroButton();
            this.openCharacterDialog(CharacterModDialog, () => this.addHeroButton());
        }, this);
        this.addChild(this.charButton);

        if (this.vektorTheme.unlockedPets.length > 0) {
            this.petButton = new PetButton();
            this.petButton.x = this.appSize.x - 100;
            this.petButton.y = this.appSize.y - 30;
            this.petButton.clicked.add(() => new PetCollectionDialog(() => this.addHeroButton()), this);
            this.addChild(this.petButton);
        }

        // reveal buttons
        this.charButton.x = 90;
    }

    private addProgressMeter() {
        if (this.isDisposed) { return; }
        this.progressBar && this.progressBar.dispose();

        const trainingDay = ServiceProvider.instance.userData.trainingDay || 0;
        const targetNumDays = ServiceProvider.instance.userData.targetTrainingDays || 40;
        // console.log("trainingDay", trainingDay, targetNumDays);
        this.progressBar = ThemeManager.theme.createProgressBar(300, 30, 0, targetNumDays, trainingDay);
        this.progressBar.x = (this.appSize.x - this.progressBar.width) * 0.5;
        this.progressBar.y = this.appSize.y - 60;
        this.addChild(this.progressBar);
    }

    private openCharacterDialog(type: Function, callback?: () => void) {
        this.characterDialog && this.characterDialog.dispose();

        this.characterDialog = <CharacterCreateDialog>Instantiator.i.instantiate(type,
            () => {
                if (this.characterDialog) this.removeChild(this.characterDialog);
                this.characterDialog = undefined;
                if (callback) {
                    callback();
                }
            });
        this.addChild(this.characterDialog);
    }

    private _lastScreenIndex: number = -10;

    private get currentScreenIndex() { return this._lastScreenIndex; }

    private initScreen(screenIndex: number, screenContainer: ContainerBase) {
        screenContainer.removeAllChildren();

        if (screenIndex < 0) { return; }

        const xbuffer = 100;
        const screenRect = new Rectangle(xbuffer, 150, this.appSize.x - xbuffer * 2, (this.appSize.y - 400));
        const multipleUnlocked = this.sortedIslands.filter(o => o.isUnlocked == true && o.isCompleted != true && o.visibleOnMenu == true).length > 1;
        const toCreate = this.sortedIslands;
        const lerp = (a: number, b: number, i: number) => (b - a) * i + a;
        const rnd = new RandomSeed(screenIndex);
        let numUnlocked = 0;
        for (let i = 0; i < this.islandsPerScreen && screenIndex * this.islandsPerScreen < toCreate.length; i++) {
            const islandIndex = screenIndex * this.islandsPerScreen + i;
            const isPlaceholder = islandIndex >= toCreate.length;
            let gameData: PlanetInfo;
            if (isPlaceholder) { //For fake planets (not decided yet, but show placeholder)
                gameData = <PlanetInfo>{ unlockedTimestamp: 0 };
                gameData.nextGame = { type: "", id: "", title: "", progVisualizerData: {}, progVisualizer: "" };
                this.sortedIslands.push(gameData);
            } else {
                gameData = toCreate[islandIndex];
            }

            this.assertIslandProgVizData(gameData, islandIndex);

            const newIsland = new GameIsland(def => {
                    // console.log("gameData", gameData);
                    (ThemeManager.theme as VektorTheme).currentEnvironment = gameData.nextGame.progVisualizerData.planet;
                    this.startGame("", def);
                }, rnd.nextMinMax(1, 3), gameData, false, multipleUnlocked);

            if (gameData.wasJustUnlocked) {
                new DoLater(newIsland, () => newIsland.unlock(), 1 + numUnlocked * 0.3);
                numUnlocked++;
            }
            const path = this.paths[screenIndex % this.paths.length];
            newIsland.x = lerp(path[Math.floor((path.length - 1) * i / (this.islandsPerScreen - 1))].x,
                path[Math.ceil((path.length - 1) * i / (this.islandsPerScreen - 1))].x,
                ((path.length - 1) * i / (this.islandsPerScreen - 1)) % 1) * screenRect.width + screenRect.x;
            newIsland.y = lerp(path[Math.floor((path.length - 1) * i / (this.islandsPerScreen - 1))].y,
                path[Math.ceil((path.length - 1) * i / (this.islandsPerScreen - 1))].y,
                ((path.length - 1) * i / (this.islandsPerScreen - 1)) % 1) * screenRect.height + screenRect.y;
            screenContainer.addChild(newIsland);
            newIsland.setStartPosition(newIsland.x, newIsland.y);
            newIsland.setScrollPosX(this.scrollPosX + (screenIndex - 1) * this.appSize.x * this.screenWidthFactor);
        }

        screenContainer.children.sort((a, b) => a.y - b.y).sort((a, b) => (<any>(<GameIsland>a).info.isUnlocked) - (<any>(<GameIsland>b).info.isUnlocked));
    }

    private changeScreen(newScreenIndex: number) {
        if (newScreenIndex < 0 || newScreenIndex > Math.floor(this.lastUnlocked / this.islandsPerScreen)) {
            console.log("changeScreen not possible");
            return;
        }

        if (Math.abs(newScreenIndex - this.currentScreenIndex) > 1) {
            for (let i = 0; i < 3; i++) {
                this.initScreen(newScreenIndex - 1 + i, this.screens[i]);
            }
        } else if (Math.abs(newScreenIndex - this.currentScreenIndex) == 1) {
            if (newScreenIndex > this.currentScreenIndex) {
                const buffer = this.screens[0];
                this.screens[0] = this.screens[1];
                this.screens[1] = this.screens[2];
                this.screens[2] = buffer;
                this.initScreen(newScreenIndex + 1, buffer);
            } else {
                const buffer = this.screens[2];
                this.screens[2] = this.screens[1];
                this.screens[1] = this.screens[0];
                this.screens[0] = buffer;
                this.initScreen(newScreenIndex - 1, buffer);
            }
        }
        this.scrollPosX += this.appSize.x * this.screenWidthFactor * (newScreenIndex > this.currentScreenIndex ? 1 : -1);
        this._lastScreenIndex = newScreenIndex;
    }

    private resetScreenPosition() {
        Tweener.addTween(this, {
            scrollPosX: 0, time: 1, onUpdate: () => {
                this.setScrollPosX(this.scrollPosX);
            }
        });
    }
    private lastUnlocked: number = -1;

    private setupIslands() {
        this.screens = [new ContainerBase(), new ContainerBase(), new ContainerBase()];
        this.screens.forEach((o, i) => { this.addChild(o); o.label = `islands${i}`; });
        this.sortedIslands = this.planetInfos.filter(o => o.visibleOnMenu);
        let targetScreen = 0;
        this.lastUnlocked = Math.max(0, this.sortedIslands.findLastIndex(o => o.isUnlocked && !o.isCompleted));
        const firstunlocked = Math.max(0, this.sortedIslands.findIndex(o => o.isUnlocked && !o.isCompleted));

        if (Settings.userHasJustLoggedIn) {
            Settings.userHasJustLoggedIn = false;
            targetScreen = Math.floor(firstunlocked / this.islandsPerScreen);
            GameMenu.lastLocation = new Point(targetScreen, 0);
        } else {
            targetScreen = GameMenu.lastLocation.x;
        }

        this.changeScreen(targetScreen);
        this.setScrollPosX(this.appSize.x);
        this.resetScreenPosition();
    }

    protected startGame(id: string, data: IPhaseDefinition) {
        //if (this.lockedInteraction) {
        //    return;
        //}
        // TODO: re-enable scroll functionality
        //if (this.dragger && this.dragger.scrollPosition) { // check since this might not be initialized when going by url-parameter
        //    TrainingPlanScreenBase.lastLocation = this.dragger.scrollPosition.clone();
        //}
        ServiceProvider.instance.audio.play("drop", { category: "fx"});
        GameMenu.lastLocation = new Point(this.currentScreenIndex, 0);
        super.startGame(id, data);
    }

    dispose() {
        this.characterDialog && this.characterDialog.dispose();
        super.dispose();
    }

    // private xxx(index: number, subIndex: number, progressionDef: any) {
    //     const keys = ObjectUtils.getProperties(progressionDef).map(_ => parseFloat(_)).filter(_ => index >= _);
    //     const key = keys.length ? keys[keys.length - 1] : ObjectUtils.getProperties(progressionDef)[0];
    //     const typeSelection = progressionDef["" + key];
    //     const typeIndex = typeSelection[subIndex % typeSelection.length];
    //     let daysHadType = 0;
    //     let typeLastStart = -1;
    //     for (let i = 0; i < keys.length; i++) {
    //         const hasType = progressionDef["" + keys[i]].indexOf(typeIndex) >= 0;
    //         if (hasType != (typeLastStart >= 0)) {
    //             if (!hasType) {
    //                 daysHadType += keys[i] - typeLastStart;
    //                 typeLastStart = -1;
    //             } else {
    //                 typeLastStart = keys[i];
    //             }
    //         }
    //     }
    //     if (typeLastStart >= 0) {
    //         daysHadType += index - keys[keys.length - 1];
    //     }
    //     return { typeIndex: typeIndex, daysHadType: daysHadType };
    // }

    private getIslandType(rand: RandomSeed, index: number) {
        const islandDistribution = [
            { s: { forestGreen: 100 }, e: { forestGreen: 100 } },
            { s: { forestGreen: 100, forestRed: 0 }, e: { forestGreen: 0, forestRed: 100 } },
            { s: { forestRed: 100 }, e: { forestRed: 100 } },
            { s: { forestRed: 100, jungleBlue: 0 }, e: { forestRed: 0, jungleBlue: 100 } },
            { s: { jungleBlue: 100 }, e: { jungleBlue: 100 } },
            { s: { jungleBlue: 100, volcano: 0 }, e: { jungleBlue: 0, volcano: 100 } },
            { s: { volcano: 100 }, e: { volcano: 100 } },
            { s: { volcano: 100, rock: 0 }, e: { volcano: 0, rock: 100 } },
            { s: { rock: 100 }, e: { rock: 100 } },
            { s: { rock: 100, ice: 0 }, e: { rock: 0, ice: 100 } },
            { s: { ice: 100 }, e: { ice: 100 } },
            { s: { ice: 100, forestGreen: 0 }, e: { ice: 0, forestGreen: 100 } } // Looping, could go for ping pong solution instead
        ];

        const screenProgression = (index / this.islandsPerScreen) % 1;
        const screenIndex = Math.floor(index / (this.islandsPerScreen));

        const n1 = islandDistribution[screenIndex % islandDistribution.length].s;
        const n2 = islandDistribution[screenIndex % islandDistribution.length].e;
        const nx = Object.keys(n1).map(o => ({
            name: o,
            probability: (ObjectUtils.getPropValue(n1, o, 0) * (1 - screenProgression)) + (ObjectUtils.getPropValue(n2, o, 0) * (screenProgression))
        }));

        let totProb = nx.map(o => o.probability).reduce((a, b) => a + b);

        totProb = rand.nextMax(totProb);
        return nx.find(o => 0 >= (totProb -= o.probability))?.name || "forestGreen";
    }

    protected assertIslandProgVizData(planetInfo: PlanetInfo, index: number) {
        let monsterTypes = [GorillaCharacter, BearCharacter, WolfCharacter, TigerCharacter, HorseCharacter, BullCharacter, RabbitCharacter]
            .map(_ => ObjectUtils.getClassName(_));

        const unlockedMonsterTypes = this.vektorTheme.unlockedMonsterTypes;
        if (unlockedMonsterTypes && unlockedMonsterTypes.length) {
            monsterTypes = unlockedMonsterTypes.map(o => o + 'Character');
        }

        const indexInScreen = index % this.islandsPerScreen;

        if (!planetInfo.nextGame.progVisualizerData) {
            planetInfo.nextGame.progVisualizerData = {};
        }
        const allbig = {
            forestGreen: [6, 7, 8],
            forestRed: [6, 7, 8],
            jungleBlue: [1, 7],
            volcano: [1, 8],
            rock: [7, 8, 9],
            ice: [1, 9],
        };

        const rand = new RandomSeed(index);
        const islandType = this.getIslandType(rand, index);

        const big = (<any>allbig)[islandType];
        const small = ArrayUtils.range(1, 10).filter(o => big.indexOf(o) == -1);
        const screenIndex = Math.floor(index / (this.islandsPerScreen));
        const rnd = new RandomSeed(screenIndex);
        const planet = islandType + (rnd.nextMax(this.islandsPerScreen - 1) == indexInScreen ? big[rand.nextMax(big.length - 1)] : small[rand.nextMax(small.length - 1)]); //(sizes[rand.nextMax(sizes.length - 1)]);//[rand.nextMax(sizes.length - 1)];
        monsterTypes = [RndUtils.randomItem(monsterTypes)];

        planetInfo.nextGame.progVisualizerData = ObjectUtils.merge({ planet: planet, monsterTypeNames: monsterTypes }, planetInfo.nextGame.progVisualizerData);
    }
}
