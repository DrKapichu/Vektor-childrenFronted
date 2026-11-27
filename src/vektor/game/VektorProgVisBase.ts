import { Graphics, Point, PointData } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { RndUtils } from "../../logiclib/utils";
import { Trigonometry } from "../../utilsPixi";
import { ChallengeStopReason, PhaseType, ProgVisualizerBase } from "../../game/ProgVisualizerBase";
import { Tweener } from "../../lib/Tweener";
import { CountDown } from "../../ui/CountDown";
import { App } from "../../App";
import { AssetDef } from "../../lib/AssetLoader";
import { BackgroundLayer } from "../../game/BackgroundLayer";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { VektorPostPhaseDialog } from "./VektorPostPhaseDialog";
import { StarAnimation } from "../StarAnimation";
import { ThemeManager } from "../../ThemeManager";
import { VektorTheme } from "../VektorTheme";
import { ExitPhaseResult } from "../../logiclib/nswagclient";
import { TimeIsUpDialog } from "../TimeIsUpDialog";

export class VektorProgVisBase extends ProgVisualizerBase {
    public isGuide = false;

    protected backLayer?: BackgroundLayer;
    protected middleLayer?: BackgroundLayer;
    protected groundLayer?: BackgroundLayer;
    protected characterLayer: ContainerBase;
    protected foreLayer?: BackgroundLayer;
    protected overlay?: ContainerBase;

    constructor() {
        super();
        this.characterLayer = new ContainerBase();
    }

    private static availableEnvironments = ["volcano01", "forestGreen01", "forestRed01", "jungleBlue01", "ice01", "rock01"];
    public get assets(): AssetDef[] {
        let assetList: AssetDef[] = [
            "effects/effectAssets.json",
        ]
        assetList = assetList.concat(VektorProgVisBase.availableEnvironments.map(o => `environments/${o}Assets.json`))
        return assetList;
    }

    // protected setupProblemRect(heightReduction = 30) {
    //     super.setupProblemRect(heightReduction);
    // }

    addContent() {
        let env = (ThemeManager.theme as VektorTheme).currentEnvironment;
        env = env?.replace(/\d*$/, "");
        if (env) {
            env = RndUtils.randomItem(VektorProgVisBase.availableEnvironments.filter(o => o.startsWith(env!)));
        }
        let prefix = env || RndUtils.randomItem(VektorProgVisBase.availableEnvironments);

        {
            // TODO: generic parallax class? 
            const groundPosY = 600;

            this.backLayer = new BackgroundLayer(1024, 0.3, 10, prefix, "_back.psd", 2);
            this.backLayer.y = groundPosY;
            this.addChild(this.backLayer);

            this.middleLayer = new BackgroundLayer(1024, 0.5, 10, prefix, "_middle.psd", 2);
            this.middleLayer.y = groundPosY;
            this.addChild(this.middleLayer);

            this.groundLayer = new BackgroundLayer(1024, 1, 10, prefix, "_ground.psd", 0.8);
            this.groundLayer.y = groundPosY;
            this.addChild(this.groundLayer);

            this.characterLayer.y = groundPosY - 65 + 15;
            this.addChild(this.characterLayer);

            this.foreLayer = new BackgroundLayer(1024, 1.3, 10, prefix, "_fore.psd", 1.2);
            this.foreLayer.y = groundPosY + 1;
            this.addChild(this.foreLayer);
        }
        
        {
            this.overlay = new ContainerBase();
            const overlayBackground = new Graphics();
            overlayBackground.fill({ color: 0x000000, alpha: 0.5 });
            overlayBackground.rect(0, 0, App.instance.rendererManager.stageWidth, App.instance.rendererManager.stageHeight);
            overlayBackground.fill();
            this.overlay.addChild(overlayBackground);
            this.addChild(this.overlay);

            this.showOverlay = false;
        }
    }

    protected setupNewPhase() {
        this.horisontalScrollValue = 500;
    }

    private _horisontalScrollValue = 0;
    public get horisontalScrollValue() { return this._horisontalScrollValue; }
    public set horisontalScrollValue(value: number) {
        this._horisontalScrollValue = value;
        this.backLayer && this.backLayer.setScrollValue(value);
        this.middleLayer && this.middleLayer.setScrollValue(value);
        this.groundLayer && this.groundLayer.setScrollValue(value);
        if (this.characterLayer) this.characterLayer.x = value;
        this.foreLayer && this.foreLayer.setScrollValue(value);
    }

    public async onStartCountDown() { //: Promise<any> {
        return new Promise<void>((res, rej) => {
            const countDown = new CountDown(5, res);
            countDown.position = Trigonometry.getInRect(this.problemRect, 0.5, 0.2);
            // countDown.position.x = Settings.appWidth * 0.5;
            // countDown.position.y = Settings.appHeight * 0.2;
            this.addChild(countDown);
        });
    }

    prepare(type: PhaseType): Promise<any> {
        //this.bgColor = type == "TEST" ? 0xc96435 : (type == "GUIDE" ? 0x777777 : 0x006a93);
        return new Promise<void>((res, rej) => {
            this.isGuide = type === "GUIDE";
            this.setupNewPhase();
            Tweener.addTween(this, { horisontalScrollValue: 0, time: type == "GUIDE" ? 2 : 1, onComplete: () => {
                this.showOverlay = true;
                res();
            } });
        });
    }

    public async beforeShowProblem(showSameAgain?: boolean) {
        this.showOverlay = true;
    }

    public postResponse(correct: boolean, finished: boolean): Promise<any> {
        if (correct) this.starAnimation();
        if (finished) this.showOverlay = false;
        return super.postResponse(correct, finished);
    }

    starAnimation(pt?: PointData) {
        if (!pt) pt = Trigonometry.getInRect(this.problemRect, 0.5, 0);
        StarAnimation.start(pt, SceneGraph.getRoot(this));
        (<VektorTheme>ThemeManager.theme).addEscrowStars(1);
    }

    protected showChallengeFinishedDialog(won: boolean, exitPhaseResult?: ExitPhaseResult) {
        const delay = 0.5;
        const theme = <VektorTheme>ThemeManager.theme;
        const totalMedals = exitPhaseResult?.numWon ?? (won ? 1 : 0);
        const previousMedals = totalMedals - (won ? 1 : 0);
        
        const previousStars = theme.stars;
        theme.addStarsFromEscrow();

        return new Promise<void>((res, rej) => {
            const closed = () => {
                if (exitPhaseResult && exitPhaseResult.minutesLeftToday !== null && exitPhaseResult.minutesLeftToday <= 0) {
                    const timeIsUpDlg = new TimeIsUpDialog(res);
                    this.addChild(timeIsUpDlg);
                } else {
                    res();
                }
            }
            const dialog = new VektorPostPhaseDialog(closed, won, previousMedals, totalMedals, previousStars, theme.stars, delay);
            this.addChild(dialog);
        });
    }

    async stopChallenge(reason: ChallengeStopReason, exitPhaseResult?: ExitPhaseResult) {
        await this.showChallengeFinishedDialog(reason == "COMPLETE", exitPhaseResult);
    }

    protected set showOverlay(value: boolean) {
        if (this.overlay) this.overlay.visible = value;
    }

    public dispose() {
        super.dispose();
        Tweener.removeTweens(this);
    }
}
