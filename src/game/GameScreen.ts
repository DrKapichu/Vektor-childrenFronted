import { DoLater } from "../lib/DoLater";
import { Logger } from "../lib/Logger";
import { Settings } from "../Settings";
import { ScreenBase } from "../ui/ScreenBase";
import { ThemeManager } from "../ThemeManager";
import { ThemeButton } from "../ui/ThemeButton";
import { Instantiator, ObjectUtils } from "../logiclib/utils";
import { GameViewNPals } from "./npals/GameViewNPals";
import { GameViewNumberline } from "./numberline/GameViewNumberline";
import { ProgVisualizerBase } from "./ProgVisualizerBase";
import { GameViewWM } from "./wm/GameViewWM";
import { GameViewTest } from "./test/GameViewTest";
import { Container } from "pixi.js";
import { GameViewQnA } from "./qna/GameViewQnA";
import { GameViewNVR } from "./nvr/GameViewNVR";
// import { GameViewJsPsych } from "./jsPsych/GameViewJsPsych";
import { GameViewAgnostic } from "./GameViewAgnostic";
import { PhaseDataWrapper } from "./PhaseDataWrapper";

export interface GameView extends Container {
    init(gameScreen: GameScreen, progViz?: ProgVisualizerBase): void;
    dispose(): void;
}

export type OnLeaveAction = "ExitToMenu" | "QuitApp"; 

export class GameScreen extends ScreenBase {
    private menuButton?: ThemeButton;
    private progVisualizer?: ProgVisualizerBase;
    // static create(data: GameDefinition): ExerciseScreen {
    //     GameScreen.assertProgressVisualizerData(data);
    //     var useHorizontal = MetaphorManager.instance.getIsHorisontal();
    //     if (useHorizontal != ConsoleCmdRenderer.getSizeIsHorizontal()) {
    //         ConsoleCmdRenderer.updateRendererSizeHorV(useHorizontal);
    //     }
    //     return new GameScreen(data);
    // }

    onLeave?: (action?: OnLeaveAction) => void;

    constructor(public id: string, private phaseDefinition: PhaseDataWrapper, private showBackButton = true) {
        super();
    }

    init() {
        // console.log("init gamescreen", this.phaseDefinition);
        this.createProgressVisualizer(this.phaseDefinition.progVisualizer, this.phaseDefinition.progVisualizerData);
        //If something went wrong during initialization, show back button anyway
        if (this.showBackButton) {
            this.menuButton = this.createBackButton();
        }

        new DoLater(this, () => this.maybeShowBackButton(), 5);
    }

    private createBackButton() {
        const button = ThemeManager.theme.createButton("map", { disableAfterClick: true }); // new ThemeButton
        button.label = "backButton";
        button.position = { x: Settings.defaultBuffer, y: Settings.defaultBuffer };
        button.clicked.add(() => this.onMenuButton());
        this.addChild(button);
        button.visible = false; //Always hide until initialization is complete
        return button;
    }

    private maybeShowBackButton() {
        if (!this.menuButton) return;
        this.menuButton.visible = true;
    }

    private static assertProgressVisualizerTypeName(typeName?: string): string {
        // return ObjectUtils.getClassName(ThemeManager.theme.getAssessmentProgressVisualizer());
        let visualizerClassName: string;
        if (!typeName || typeName == "halfScreen") {
            visualizerClassName = ObjectUtils.getClassName(ThemeManager.theme.getHalfScreenProgressVisualizer());
        } else if (typeName == "fullScreen") {
            visualizerClassName = ObjectUtils.getClassName(ThemeManager.theme.getFullScreenProgressVisualizer());
        } else if (typeName == "assessment") {
            visualizerClassName = ObjectUtils.getClassName(ThemeManager.theme.getAssessmentProgressVisualizer());
        } else {
            console.warn(`Testscreen: prog visualizer should ony be set to halfScreen or fullScreen, was: ${typeName}`);
            visualizerClassName = typeName;
        }
        return visualizerClassName;
    }

    private createProgressVisualizer(typeName?: string, data?: any) {
        typeName = GameScreen.assertProgressVisualizerTypeName(typeName);
        this.progVisualizer = Instantiator.i.instantiate(typeName, this.id, data) as ProgVisualizerBase;
        if (!this.progVisualizer) {
            throw new Error(`No progVisualizer: ${typeName}`, data);
        }

        ObjectUtils.override(this.progVisualizer, data);

        this.addChild(this.progVisualizer);

        this.assetsToLoad = this.assetsToLoad.concat(this.progVisualizer.assets);
    }

    protected loadComplete() {
        // console.log("GameScreen loadComplete");
        if (this.isDisposed) {
            Logger.warn("ExerciseScreen disposed " + this.id);
            return;
        }
        if (!this.progVisualizer) {
            Logger.error("No progVisualizer in GameScreen / " + this.id);
            // this.createProgressVisualizer(this.progVizData.type, this.progVizData.data);
        }
        try {
            this.progVisualizer && this.progVisualizer.init(this.phaseDefinition.endCriteria);
        } catch (err) {
            Logger.error("progVisualizer.init failed in " + this.id + " " + err);
        }

        this.getNextPhase();
    }

    public getNextPhase() { // called from view - not a good design
        if (this.view) {
            this.view.dispose();
            this.view = undefined;
        }

        this.maybeShowBackButton();

        // if (phaseData.type == "Dialog") { //TODO: what is this? Can it be implemented so it fits with the rest of the phase system?
        //     if (this.currentPhase?.currentProblem) this.currentPhase.currentProblem.hide();
        //     new DialogGeneric(phaseData);
        //     return;
        // }

        if (!this.progVisualizer) throw new Error("No progViz");

        const cleanLcId = this.id.split("#")[0].toLowerCase();
        const resolvedView = this.createView(cleanLcId) || this.createView(this.phaseDefinition.stimuliType || "", true);
        // console.log("creating view", resolvedView ? ObjectUtils.getClassName(resolvedView) : "N/A", this.phaseDefinition);
        if (resolvedView)
            this.view = resolvedView;
        else {
            console.warn("fallback view for", this.id, this.phaseDefinition);
            this.view = new GameViewTest(this.phaseDefinition);
        }

        this.addChild(this.view);
        this.view.init(this, this.progVisualizer);
        // console.log("gamescreen: inited view", ObjectUtils.getClassName(this.view));
    }

    private createView(type: string, useFallback: boolean = false) {
        type = type.toLowerCase();
        // console.log("try create", type);
        if (type.startsWith("wm")) {
            return new GameViewWM(this.phaseDefinition);
        } else if (type.startsWith("jspsych")) {
            throw new Error("Not implemented (JsPsych-jb dependency missing)")
            // return new GameViewJsPsych(this.phaseDefinition);
        } else {
            switch (type) {
                case "npals":
                    return new GameViewNPals(this.phaseDefinition);
                case "numberline":
                    return new GameViewNumberline(this.phaseDefinition);
                case "qna":
                    return new GameViewQnA(this.phaseDefinition);
                case "nvr_so":
                case "nvr_rp":
                    return new GameViewNVR(this.phaseDefinition);
                default:
                    if (useFallback) {
                        console.log("fallback agnostic", type);
                        return new GameViewAgnostic(this.phaseDefinition);
                    } else {
                        return null;
                    }
            }
        }
    }

    private view?: GameView;
    getProgVisualizerTemp() { return this.progVisualizer; }

    public onMenuButton() {
        this.leaveTest("ExitToMenu");
    }

    private isTestLeft = false;
    public leaveTest(action?: OnLeaveAction) {
        if (this.isTestLeft) {
            return;
        }

        // //TODO: move out to data layer
        // var actionsList = TriggerManager.instance.checkTriggers(TriggerTimeType.LEAVE_TEST); // active triggers
        // if (actionsList.length > 0) {
        //     TriggerManager.instance.activateList(actionsList,() => this.leaveTest());
        //     return;
        // }

        this.isTestLeft = true;

        // if (GameState.checkIfTimeIsUp(0)) {
        //     (<CognitionMattersApp>App.instance).showTimeIsUpDialog();
        //     return;
        // }
        // console.log("leave test");
        this.onLeave && this.onLeave(action);
    }

    public dispose() {
        super.dispose();
        DoLater.removeAllObjectFunctions(this);
    }
}
