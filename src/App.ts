import { AlphaFilter, Application, Container, Graphics, Rectangle, Renderer } from "pixi.js";
import { AppBase, SizeChangeArgs } from "./AppBase";
import { GameScreen, OnLeaveAction } from "./game/GameScreen";
import { AssetLoader } from "./lib/AssetLoader";
import { Tweener } from "./lib/Tweener";
import { EnterPhaseResultEx, type ExtendedError, IExtendedError, IPhaseDefinition, UserDataDto } from "./logiclib/nswagclient";
import { ApiWrapperFake } from "./logiclib/ApiWrapperFake";
import { ServiceProvider } from "./logiclib/serviceProvider";
import { ThemeManager } from "./ThemeManager";
import { GameMenu } from "./vektor/map/GameMenu";
import { VektorTheme } from "./vektor/VektorTheme";
import { ScreenBase } from "./ui/ScreenBase";
import { VektorBattleProgVis } from "./vektor/game/VektorBattleProgVis";
import { Instantiator, ObjectUtils } from "./logiclib/utils";
import { LoginDialog } from "./vektor/LoginDialog";
import { CharacterModelHero } from "./vektor/characters/hero/CharacterModelHero";
import { VektorTimeProgVis } from "./vektor/game/VektorTimeProgVis";
import { AchievementTriggerAction, UnlockMonsterTriggerAction, UnlockPetTriggerAction } from "./vektor/MagicCutSceneTriggerAction";
import { VektorProgVisRace } from "./vektor/game/VektorProgVisRace";
import { createPhaseDataWrapper } from "./game/PhaseDataWrapper";
import { DialogAlert } from "./ui/DialogAlert";
import { DialogGeneric } from "./game/verbal/DialogGeneric";
import { ErrorHandling } from "./ErrorHandling";
import { TriggerManager } from "./TriggerManager";
import { ContainerBase } from "./lib/graphics/ContainerBase";
import { LoggingTools } from "./logiclib/logging";
import { UsernameOverlay } from "./UsernameOverlay";
import { AudioMgr, WrappingAudioManager } from "./logiclib/audio";
import { Checkbox } from "./ui/Checkbox";
import { LoadingOverlay } from "./ui/LoadingOverlay";
import { GameMenuBase } from "./ui/GameMenuBase";


export class App extends AppBase {
    static get instance() { return AppBase.instance as App; }
    private usernameOverlay?: UsernameOverlay;

    constructor() {
        super();
        ThemeManager.theme = new VektorTheme();
    }

    async init() {
        const pixi = new Application();
        const canvas = document.getElementById("pixiCanvas") as HTMLCanvasElement;
        await pixi.init({ canvas: canvas, preference: "webgpu", background: '#000000', antialias: true, resizeTo: undefined }); //1099bb resizeTo: window, 
        super.initPixi(pixi);
        // canvas.setAttribute("width", `100%`);
        // canvas.setAttribute("height", `100%`);
        canvas.style.width = `100%`;
        canvas.style.height = `100%`;

        const sendError = async (err: IExtendedError) => {
            if (err.message && err.message.indexOf("NetworkError when attempting to fetch resource") >= 0) {
                console.log(`Skip send: ${err.message}`)
                return;
            }
            err.username = this.currentUsername;
            console.log("send error", err);
            try {
                await ServiceProvider.instance.apiWrapper.sendError(err);
            } catch {
                console.log("send err failed");
            }
        }
        ErrorHandling.setupTopLevelErrorHandling(window, err => sendError(err));
        LoggingTools.onLog = item => {
            if (item.level != "error") return;
            // console.log("asd", item.data);
            sendError({ message: item.data.map(o => `${o}`).join(", ") });
        };

        // pixiApp.renderer.events.supportsPointerEvents
        
        // pixi.stage.on("globalpointermove", e => console.log("aqq", e.globalX, e.globalY))

        const resizeFunc = (arg: SizeChangeArgs) => {
            const container = document.getElementById("canvasContainer");
            if (container == null) throw new Error("canvasContainer not found");
            //console.log("aaa", canvas.clientWidth, canvas.width, arg);
            const minScale = Math.min(arg.width / ThemeManager.theme.stageSize.x, arg.height / ThemeManager.theme.stageSize.y);
            const size = { 
                x: Math.floor(ThemeManager.theme.stageSize.x * minScale),
                y: Math.floor(ThemeManager.theme.stageSize.y * minScale)
            };
            pixi.stage.scale = minScale;
            pixi.renderer.resize(arg.width, arg.height);

            pixi.stage.filters = [new AlphaFilter()]
            pixi.stage.filterArea = new Rectangle(0, 0, ThemeManager.theme.stageSize.x, ThemeManager.theme.stageSize.y);
            // pixi.stage.width = size.x;
            // pixi.stage.height = size.y
            // pixi.stage.width = ThemeManager.theme.stageSize.x;
            // pixi.stage.height = ThemeManager.theme.stageSize.y;
            // pixi.stage.x = Math.floor((arg.width - size.x) / 2);
            // pixi.stage.x = 50;
            // const diff = { x: 0 };
            // pixi.stage.y = 150;

            // canvas.setAttribute("width", `${size.x - 5}px`);
            // canvas.setAttribute("height", `${size.y - 5}px`);
            canvas.style.marginLeft = `${Math.max(0, Math.floor((arg.width - size.x) / 2))}px`;
            //canvas.style.marginLeft = `${Math.max(0, arg.width - canvas.clientWidth)}px`;
            // console.log("adsa", { argWidth: arg.width, clientWidth: canvas.clientWidth, stageWidth: ThemeManager.theme.stageSize.x });
        }
        this.onSizeChange.add(resizeFunc);
        resizeFunc(this.createSizeChangeArgs());

        await super.init();
        AudioMgr.i?.preload(["drop"], "fx").catch(() => {});
        [
            VektorBattleProgVis,
            VektorTimeProgVis,
            VektorProgVisRace // TODO: add theme-independend aliases like "ProgressVisualizer", "TimeProgressVisualizer",  
        ].forEach(o => Instantiator.i.addClassConstructor(o));
    }

    protected override initPixi(pixi: Application<Renderer>): void {
        super.initPixi(pixi);
    }

    private loginDialog?: LoginDialog;
    async openLoginScreen() {
        if (this.loginDialog) this.loginDialog.dispose();

        const latestSession = ServiceProvider.instance.storageTracker.getLatestSession();
        const msSinceTouch = latestSession == null ? null : Date.now() - latestSession.touched;
        const reuseLastUsername = msSinceTouch == null ? false : msSinceTouch < 1 * 60 * 1000;

        const usernamePreset = ServiceProvider.instance.config.api.autoLoginUsername
            || reuseLastUsername ? latestSession?.username : undefined;
        const dlg = new LoginDialog(usernamePreset, (username, save) => { 
            dlg.dispose();
            this.login(username);
            // TODO: login
        });
        if (this.usernameOverlay) this.usernameOverlay.username = "";
        this.loginDialog = dlg;
        this.root.addChild(dlg);

        const fullscreenButton = new FullScreenButton();
        fullscreenButton.zIndex = 1000;
        // pixi.stage.addChild(fullscreenButton);
        fullscreenButton.x = this.rendererManager.stageWidth - fullscreenButton.width;
        fullscreenButton.y = this.rendererManager.stageHeight - fullscreenButton.height;
        this.root.addChild(fullscreenButton);

        if (ServiceProvider.instance.audio instanceof WrappingAudioManager) {
            const audio = ServiceProvider.instance.audio as WrappingAudioManager;
            const cb = new Checkbox(false, "Snd5", (v, _) => audio.useHtml5 = v);
            cb.x = 10;
            cb.y = 10;
            cb.zIndex = -1;
            this.root.addChild(cb);
            //ServiceProvider.instance.audio.useHtml5
        }

        this.usernameOverlay = new UsernameOverlay("");
        this.usernameOverlay.zIndex = 1001;
        this.root.addChild(this.usernameOverlay);
    }

    async handleUserData(userData?: UserDataDto) {
        if (userData == null) {
            userData = await ServiceProvider.instance.apiWrapper.getUserData();
        }
        if (userData) {
            ServiceProvider.instance.userData = userData;
            if (userData.userData) {
                CharacterModelHero.definition = userData.userData;
            }
            if (userData.metaphorData) {
                ThemeManager.theme.load(userData?.metaphorData);
            }
        }
    }

    private currentUsername?: string;
    async login(username: string) {
        const showError = (message: string, details?: string) => {
            console.error(message);
            this.currentUsername = undefined;
            this.root.addChild(
                // new DialogAlert({ title: "Error", text: loginResult.error, buttonText: "OK", closeCallback: () => { this.openLoginScreen()} })
                new DialogGeneric({ title: "Error", description: message, image: "student_raise_hand.png" }, () => this.openLoginScreen())
            );
        };

        username = username.trim();
        const isOfflineDemo = ServiceProvider.instance.apiWrapper instanceof ApiWrapperFake;
        if (isOfflineDemo && username.length > 0) {
        } else if (username.indexOf("test") == 0) {
        } else if (username.length < 4 || username.indexOf(" ") < 0) {
            this.openLoginScreen();
            return;
        }
        this.currentUsername = username;

        try {
            const loginResult = await ServiceProvider.instance.apiWrapper.login(username);
            if (loginResult.error) {
                showError(loginResult.error);
            } else {
                if (this.usernameOverlay) this.usernameOverlay.username = username;
                LoggingTools.clearHistory();
                await this.handleUserData();
                const usernameToTrack = username; //username.startsWith("test") ? "" : username; // don't track test logins
                ServiceProvider.instance.storageTracker.trackUser(usernameToTrack);
                this.openMenuScreen();
            }
        } catch (err) {
            const errMsg = ErrorHandling.getErrorObject(err);
            showError(errMsg.message || "ERROR", (errMsg as ExtendedError)?.httpResponse);
        }
    }

    private currentScreen?: ScreenBase;

    private async loadGameData(gameId: string) {
        let gameData: IPhaseDefinition = { type: "", id: gameId, title: "", progVisualizerData: {}, progVisualizer: "" };

        const conf = await ServiceProvider.instance.apiWrapper.enterGame(gameId);
        const userConfig: any = {};
        const urlLevel = parseFloat(ServiceProvider.instance.urlParameters.get("level") || "");
        if (!isNaN(urlLevel)) {
            
            ObjectUtils.setPropertyByPath(userConfig, "LevelManager.Level", urlLevel);
            //userConfig.LevelManager = { Level: 132 };
        }
        const phaseInfo = await ServiceProvider.instance.apiWrapper.enterPhase(Object.keys(userConfig).length ? userConfig : null);
        // console.log("phaseInfo", phaseInfo?.meta.endCriteria);
        // if (phaseInfo?.enterPhaseResult.phaseDefinition)
        //     gameData = phaseInfo?.enterPhaseResult.phaseDefinition as IPhaseDefinition;

        return phaseInfo;
    }

    private get showBackButton() { return this.currentUsername?.indexOf("test") === 0 || ServiceProvider.instance.apiWrapper instanceof ApiWrapperFake; }
    async startGameForce(gameId: string, data: EnterPhaseResultEx) {
        const dataWrapper = createPhaseDataWrapper(data);
        // console.log("starting game", gameId, data);
        const screen = new GameScreen(gameId, dataWrapper, this.showBackButton);
        screen.init();
        await screen.preload();
        // console.log("preloaded game", gameId);

        this.currentScreen?.dispose();

        this.currentScreen = screen;
        this.root.addChild(screen);
        // screen.getProgVisualizerTemp()?.prepare("TEST");
        screen.onLeave = (action?: OnLeaveAction) => {
            // console.log("App: game onLeave");
            ServiceProvider.instance.apiWrapper.exitGame().then(egResult => {
                console.log("upcoming", egResult?.hasUpcomingPhase, action, data.enterPhaseResult.phaseDefinition?.phase);
                if (action === "QuitApp") {
                    ServiceProvider.instance.apiWrapper.logout().then(() => {
                        //this.openLoginScreen();
                        window.location.reload();
                    });
                } else if (egResult?.hasUpcomingPhase && action !== "ExitToMenu" && data.enterPhaseResult.phaseDefinition?.phase == "GUIDE") {
                    console.log("Was GUIDE phase, has upcoming: Auto-start next phase");
                    this.startGame(gameId);
                } else {
                    if (ServiceProvider.instance.getConfigParameter("logoutAfterOneGame") === "1") {
                        ServiceProvider.instance.apiWrapper.logout().then(() => {
                            window.location.reload();
                        });
                    } else {
                        this.openMenuScreen();
                    }
                }
            })
        };
    }

    async startGame(gameId: string) {
        console.log("Start game", gameId);

        const loadingOverlay = new LoadingOverlay();
        loadingOverlay.zIndex = 2000;
        this.root.addChild(loadingOverlay);

        try {
            const data = await this.loadGameData(gameId);
            if (!data) {
                throw new Error(`No game data returned for ${gameId}`);
            }

            if (!data.progVisualizer) {
                if (data.type == "PhaseArrows") {
                    data.progVisualizer = "";
                }
            }

            await this.startGameForce(gameId, data);
        } catch (err) {
            console.error("Failed to start game", gameId, err);
            if (this.currentScreen instanceof GameMenuBase) {
                this.currentScreen.resetStartLock();
            }
            const errMsg = ErrorHandling.getErrorObject(err);
            this.root.addChild(
                new DialogGeneric(
                    {
                        title: "Connection Error",
                        description: errMsg.message || "Could not load exercise. Please try again.",
                        closeButtonText: "Retry"
                    },
                    () => {
                        this.startGame(gameId);
                    }
                )
            );
        } finally {
            loadingOverlay.dispose();
        }
    }

    async openMenuScreen() {
        const gameId = ServiceProvider.instance.urlParameters.get("gameId") || ServiceProvider.instance.urlParameters.get("g");
        if (gameId) {
            this.startGame(gameId);
            return;
        }
        this.currentScreen?.dispose();

        const loadingOverlay = new LoadingOverlay();
        loadingOverlay.zIndex = 2000;
        this.root.addChild(loadingOverlay);

        try {
            await this.handleUserData();

            const triggered = await new TriggerManager().check(() => {
                this.openMenuScreen();
            });
            if (triggered instanceof Container) {
                this.root.addChild(triggered);
            } else {
                const menu = new GameMenu(ThemeManager.theme, ServiceProvider.instance.apiWrapper, this.showBackButton);
                this.currentScreen = menu;
                menu.onStartGame.add(def => {
                    const gameId = def.data?.id || def.id || "numberline"; // npals numberline WM_grid WM_circle WM_rotate WM_numbers
                    this.startGame(gameId);
                });
                await AssetLoader.preload(this.currentScreen.assetsToLoad);
                this.currentScreen.init();
                await this.currentScreen.preload();
                this.root.addChild(this.currentScreen);
            }
        } catch (err) {
            console.error("Failed to open menu screen", err);
            const errMsg = ErrorHandling.getErrorObject(err);
            this.root.addChild(
                new DialogGeneric(
                    {
                        title: "Connection Error",
                        description: errMsg.message || "Could not load map. Please try again.",
                        closeButtonText: "Retry"
                    },
                    () => {
                        this.openMenuScreen();
                    }
                )
            );
        } finally {
            loadingOverlay.dispose();
        }
    };
}

export class FullScreenButton extends ContainerBase {
    constructor() {
        super();

        if (document.fullscreenEnabled)
            this.addButton();
    }

    private addButton() {
        const btn = new Graphics()
            .fill({ color: "black", alpha: 0.3 })
            .rect(0, 0, 40, 40)
            .fill()
            .rect(0, 0, 40, 40)
            .stroke({ width: 4, color: "white"})
            ;
        btn.interactive = true;

        // console.log("fullscreen", document.fullscreenElement, document.fullscreenEnabled)

        let isFullScreen = document.fullscreenElement != null;
        this.addChild(btn);
        btn.onclick = e => {
            if (isFullScreen)
                document.exitFullscreen();
            else
                document.documentElement.requestFullscreen({ navigationUI: "hide" });
            isFullScreen = !isFullScreen;
        };
    }
}