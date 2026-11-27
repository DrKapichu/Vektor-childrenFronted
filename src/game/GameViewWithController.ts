import { ApiWrapper } from "../logiclib/apiWrapper";
import { AgnosticGameController } from "../logiclib/controllers/agnosticGameController";
import { GameController, Phase } from "../logiclib/controllers/gameController";
import { NPalsController } from "../logiclib/controllers/npalsController";
import { NumberlineController } from "../logiclib/controllers/numberlineController";
import { NVRController } from "../logiclib/controllers/nvrController";
import { QnAController } from "../logiclib/controllers/qnaController";
import { WMCircleController, WMNumbersController, WMGridController } from "../logiclib/controllers/wmController";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { GameViewBase } from "./GameViewBase";
import { InterStimuliDialog } from "./InterStimuliDialog";
import { PhaseDataWrapper } from "./PhaseDataWrapper";

export abstract class GameViewWithController extends GameViewBase {
    protected controller: GameController;
    constructor(phaseData: PhaseDataWrapper) {
        super(phaseData);
        const controller = GameViewWithController.createControllerFrom(ServiceProvider.instance.apiWrapper, phaseData.stimuliType || phaseData.type);
        if (!controller) throw new Error(`No controller for ${phaseData.stimuliType}`);
        // console.log("c GameViewWithController", ObjectUtils.getClassName(controller));
        this.controller = controller;
    }

    protected abstract controllerHookup(): void;
    protected controllerHookupMain(skip?: { responseAnalyzed?: boolean, phaseChange?: boolean}) {
        const signals = this.controller.signals;
        if (skip?.responseAnalyzed !== true) {
            signals.responseAnalyzed.add(arg => {
                if (!this.progVisualizer) return;
                this.progVisualizer.postResponse(arg.correct, arg.finished); // TODO: some views might want to do this at a later time
            });
        }
        if (skip?.phaseChange !== true) {
            signals.phaseChange.add(arg => {
                if (this.progVisualizer) {
                    if (arg.phase == Phase.fetchStimulus) {
                        this.progVisualizer.beforeShowProblem();
                    } else if (arg.phase == Phase.postResponse) {

                    }
                }
            });
        }
        signals.progressUpdate.add(arg => {
            // console.log("gvwc", arg);
            if (this.progVisualizer) this.progVisualizer.progress = arg;
        });
        signals.levelUpdate.add(arg => { this.updateLevel(arg.current); });

        let isComplete = false;
        signals.completed.add(async arg => {
            if (isComplete) {
                console.warn("already complete! skip");
                return;
            }
            isComplete = true;
            await this.endPhase();
        });
    }

    private levelHistory: number[] = [];
    protected configureInterstimuli() {
        let top: number | null = null;
        let newRecord = false;
        this.controller.signals.levelUpdate.add(arg => {
            this.levelHistory.push(arg.current);
            if (top != null) {
                newRecord = arg.top > top;
            }
            top = arg.top | Math.max(...this.levelHistory);
        });

        this.controller.signals.responseAnalyzed.add(arg => {
            if (!arg.finished) return;
            const current = this.levelHistory[this.levelHistory.length - 1] || 0;
            const last = this.levelHistory[this.levelHistory.length - 2] || current;
            const dialog = new InterStimuliDialog(last, current, top || 0, newRecord, () => {
                dialog.dispose();
                this.controller.start();
            });
            this.addChild(dialog);
        });
    }

    protected async startTest() {
        // console.log("startTest", ObjectUtils.getClassName(this));
        this.controllerHookup();
        await this.controller.init();
        return super.startTest();
    }

    static createControllerFrom(api: ApiWrapper, stimuliType?: string) {
        // console.log("stimType", stimuliType);
        switch (stimuliType) {
            case "WM_CIRCLE":
                return new WMCircleController(api);
            case "WM_NUMBERS":
                return new WMNumbersController(api);
            case "WM_ROTATE":
            case "WM_GRID":
            case "WM_CRUSH":
                return new WMGridController(api);
            case "NPALS":
            case "TEN_PALS":
            case "PhaseTenPals":
                return new NPalsController(api);
            case "NUMBERLINE":
            case "ARROWS":
            case "PhaseArrows":
                return new NumberlineController(api);
            case "QnA":
                return new QnAController(api);
            case "NVR_SO":
            case "NVR_RP":
                return new NVRController(api);
            default:
                console.warn("Fallback controller for stimuliType", stimuliType)
                return new AgnosticGameController(api);
        }
    }
}
