import { ApiWrapper } from "../apiWrapper";
import { SignalX1, SignalX1Public } from "../signals";
import { type GameController, GameControllerUtils, GameSignalsBase, type GameSignalsPublic, Phase } from "./gameController";

export type AddItemArgs = { stimuli: any }

export interface GameSignalsPublicAgnostic extends GameSignalsPublic {
    get addItems(): SignalX1Public<AddItemArgs>;
    // removeAllByTarget(target: Object): void;
}

export class GameSignalsAgnostic extends GameSignalsBase implements GameSignalsPublicAgnostic {
    _addItems = new SignalX1<AddItemArgs>();
    public get addItems() { return this._addItems.consumer; }
    // removeAllByTarget(target: Object) {
    //     this.addItems.removeByTarget(target);
    //     this.enable.removeByTarget(target);
    // }
}

export class AgnosticGameController implements GameController {
    private _signals = new GameSignalsAgnostic();
    constructor(protected api: ApiWrapper) {
    }

    async init() {
        const enterPhaseResultEx = await this.api.enterPhase();
        if (enterPhaseResultEx) {
            GameControllerUtils.updateLevelAndProgress(this._signals, enterPhaseResultEx?.meta);
        }
    }

    resetSignals() {
        this._signals = new GameSignalsAgnostic();
    }

    async start() {
        this._signals._phaseChange.dispatch({ phase: Phase.fetchStimulus });
        // console.log("Agnostic: call nextStimuliAndSolution");
        const stimSol = await this.api.nextStimuliAndSolution();
        if (!stimSol) {
            this._signals._completed.dispatch({ });
            return false;
        }
        const spec = <any>stimSol.stimuli;
        // console.log("agnostic spec", spec);
        await this._signals._addItems.dispatch({ stimuli: spec });
        this._signals._enable.dispatch({ value: true });
        return true;
    }

    get signals(): GameSignalsPublicAgnostic {
        return this._signals;
    }

    respond(response: string) {
        // console.log("agnostic response - register", response);
        this.api.registerResponse(response).then(result => {
            // console.log("agnostic response - result", result);
            if (result?.analysis?.isFinished) {
                //this.meta = result.result.meta;
                GameControllerUtils.updateLevelAndProgress(this._signals, result?.meta);
            }
            this._signals._responseAnalyzed.dispatch({
                ...result?.analysis,
                correct: result?.analysis?.isCorrect == true,
                finished: result?.analysis?.isFinished == true
             });
        });
    }

}