import { Rectangle } from "pixi.js";
import { AssetDef, AssetLoader } from "../lib/AssetLoader";
import { DoLater } from "../lib/DoLater";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { IPhaseDefinition } from "../logiclib/nswagclient";
import { SignalX1Public } from "../logiclib/signals";
import { LevelIndicator } from "../ui/LevelIndicator";
import { RectangleUtils } from "../utilsPixi";
import { GameScreen, GameView } from "./GameScreen";
import { ChallengeStopReason, PhaseType, ProgVisualizer, ProgVisualizerBase } from "./ProgVisualizerBase";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { PhaseDataWrapper } from "./PhaseDataWrapper";

export interface IProblem extends ContainerBase {
    get completedProblem(): SignalX1Public<boolean>;
    hide(): void;
    onInit(): void;
}

export abstract class GameViewBase extends ContainerBase implements GameView {
    private gameScreen?: GameScreen;
    protected progVisualizer?: ProgVisualizer;
    protected assetsToLoad: AssetDef[] = [];

    protected levelIndicator = new LevelIndicator();

    protected get progVizOrThrow() { if (!this.progVisualizer) throw new Error("No progViz"); return this.progVisualizer; }

    constructor(protected phaseData: PhaseDataWrapper) {
        super();
    }

    init(gameScreen: GameScreen, progVisualizer: ProgVisualizerBase) {
        this.gameScreen = gameScreen;
        this.progVisualizer = progVisualizer;

        const rect = this.progVisualizer?.problemRect || new Rectangle(0, 0, 500, 500);
        this.levelIndicator.position = { x: RectangleUtils.getPoint(rect).x, y: rect.top };
        this.levelIndicator.setRelativePivot({x: 0.5, y: 0});
        this.levelIndicator.visible = false;
        this.addChild(this.levelIndicator);

        this.visible = false;
        this.subInit();
        this.preLoad();
        this.loadComplete();
    }

    protected subInit() {
    }

    private async preLoad() {
        // console.log("preload", this.assetsToLoad);
        await AssetLoader.preload(this.assetsToLoad);
        //TODO: Verify user didn't leave test before load was complete
    }

    protected loadComplete() {
        // console.log("GameViewBase loadComplete");
        this.progVizOrThrow.prepare(this.phaseData.phase as PhaseType || "TEST").then(() => {
            // console.log("prepared");
            this.startTest();
         });
        this.show();
    }

    protected async startTest() {
        // console.log("GameViewBase startTest", ObjectUtils.getClassName(this));
        await this.progVizOrThrow.startChallenge();
        // this.pr.currentPhase.registerStartPhase();

        // if there is an end time criteria setup this here:
        const endCriteria = this.phaseData.endCriteriaData?.end;
        if (endCriteria?.type?.toString() === "TIME") { // TODO: nswag type generated for property "type"
            if (endCriteria?.value != null && endCriteria?.value > 0) {
                // TODO: new DoLater(this, this.endPhase, endCriteria.value * 1000);
                // Nope, there are lags in communication - timer must only tick while user it NOT waiting for network
            }
        }
    }

    protected updateLevel(level: number) {
        this.levelIndicator.setLevel(level);
    }

    protected isPhaseEnded = false;
    protected async endPhase() {
        if (this.isPhaseEnded) { // double check that this isn't called twice
            console.warn("already ended; exit");
            return;
        }
        // console.log("GameViewBase: endPhase");
        this.isPhaseEnded = true;

        DoLater.clearCallsToFunction(this, this.endPhase);
        // DoLater.clearCallsToFunction(this, this.startNextProblem);

        // TODO: we should not know about gameScreen - it should listen to events instead
        const exitPhaseResult = await ServiceProvider.instance.apiWrapper.exitPhase();
        // console.log("ExitPhaseResult", exitPhaseResult);

        this.visible = false;
        if (this.phaseData.phase || "TEST" == "TEST") {
            const reason: ChallengeStopReason = exitPhaseResult?.won ? "COMPLETE" : "FAIL";
            await this.progVizOrThrow.stopChallenge(reason, exitPhaseResult);
            if (exitPhaseResult && exitPhaseResult.minutesLeftToday !== null && exitPhaseResult.minutesLeftToday <= 0) {
                this.gameScreen?.leaveTest("QuitApp");
                return;
            }
        } else {
        }
        // if (!this.gameScreen) throw new Error("No gameScreen");
        this.gameScreen?.leaveTest();
    }

    protected show() {
        this.visible = true;
    }

    public dispose() {
        this.isPhaseEnded = true;
        DoLater.removeAllObjectFunctions(this);
        this.gameScreen = undefined;
        this.isDisposed = true;
        super.dispose();
    }
}
