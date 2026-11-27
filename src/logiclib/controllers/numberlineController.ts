import { ApiWrapper } from "../apiWrapper";
import { SignalX1, SignalX1Public } from "../signals";
import { GameControllerBase, GameControllerUtils, GameSignalsBase, Phase, type GameSignalsPublic } from "./gameController";

export type ProblemArgs = { problem: NlStimuli };
export type SolvedPartialArgs = { value: number };

export interface GameSignalsPublicNumberline extends GameSignalsPublic {
    get showProblem(): SignalX1Public<ProblemArgs>;
    get solvedPartial(): SignalX1Public<SolvedPartialArgs>;
}

export class GameSignalsNumberline extends GameSignalsBase implements GameSignalsPublicNumberline {
    _showProblem = new SignalX1<ProblemArgs>();
    get showProblem() { return this._showProblem.consumer; }

    _solvedPartial = new SignalX1<SolvedPartialArgs>();
    get solvedPartial() { return this._solvedPartial.consumer; }
}

export type NumberlineConf = {
    min: number,
    max: number
    step: number,
    firstAltFilled: boolean,
    numberFrequency: number,
    numberDecimals: number,
    numberFraction: number,
    fiveMarker: string
};

export type DisplayType = "LONGBAR" | "SHORTBAR" | "VERTICALBAR" | "CIRCLE" | "POLYGON" | "GRID";

export type DisplayConf = {
    decimals: number,
    fraction: number,
    revealAnswer: boolean,
    displayType?: DisplayType
};

export type zNlStimuli = {
    stepAlternatives: number[],
    correctValue: number,
    numberLineData: NumberlineConf, //splitProblemString.length > 2 ? splitProblemString[2] as any[] : [0.0,10.0,1.0,false,1.0,0.0,0.0,"5"],
    displayData: DisplayConf, //splitProblemString.length > 3 ? splitProblemString[3] as any[] : [0,0,false,""],
    showDemoAnimation?: boolean,
};

export type NlStimuli = {
    answer: number;
    alternatives: number[];
    showDemoAnimation: boolean;
    playNumberSound: boolean;
    showHelpArrow: boolean;
    revealAnswer: boolean;

    line: NumberlineConf;
    display: DisplayConf;
};

export class NumberlineController extends GameControllerBase { //implements GameController {
    protected _signals = new GameSignalsNumberline();
    get signals(): GameSignalsPublicNumberline { return this._signals; }

    constructor(protected api: ApiWrapper) { super(); }

    async init() {
        const enterPhaseResultEx = await this.api.enterPhase();
        if (enterPhaseResultEx) { // TODO: same for all controllers, no?
            GameControllerUtils.updateLevelAndProgress(this._signals, enterPhaseResultEx?.meta);
        }
    }

    private currentProblem?: NlStimuli;
    async start() {
        this.setCurrentPhase(Phase.fetchStimulus);
        const stimSol = await this.api.nextStimuliAndSolution();
        this.setCurrentPhase(Phase.preStimulus);
        console.log("stims", stimSol);
        if (!stimSol) {
            this._signals._completed.dispatch({ });
            return false;
        }
        const tmpParsed = NumberlineController.extractProblemString(stimSol?.stimuli.problemString || "");
        this.currentProblem = <NlStimuli><any>stimSol.stimuli;
        console.log("as", tmpParsed.line, this.currentProblem.line);
        this._signals._showProblem.dispatch({ problem: this.currentProblem });

        return true;
    }

    async respond(pos: number) {
        if (!this.currentProblem) throw new Error("no prob");

        const result = await this.api.registerResponse([pos]);
        if (result?.meta && result?.analysis?.isFinished == true)
            GameControllerUtils.updateLevelAndProgress(this._signals, result.meta);

        await this._signals._responseAnalyzed.dispatch({ correct: result?.analysis?.isCorrect == true, finished: result?.analysis?.isFinished == true });

        if (result?.analysis?.isFinished != true && result?.analysis?.isCorrect == true) {
            if (this.currentProblem.alternatives.indexOf(pos) >= 0) { // stepAlternatives
                this._signals._solvedPartial.dispatch({ value: pos });
                // this.numberline.upperHandle.setPosition(pos, true);
            }
        }
    }

    public static extractProblemString(problemString: string) {
        if (!problemString) problemString = `[[8.0],8.0,[0.0,10.0,1.0,false,1.0,0.0,0.0,"5"],[0,0,false,""]]`;
        const splitProblemString = JSON.parse(problemString);
        if (splitProblemString.length < 4) {
            console.error("incorrect nl data", problemString);
        }

        const parseNlData = (split: any[]) => {
            return <NumberlineConf> {
                min: parseFloat(split[0]),
                max: parseFloat(split[1]),
                step: parseFloat(split[2]),
                firstAltFilled: !!split[3],
                numberFrequency: parseFloat(split[4]),
                numberDecimals: parseFloat(split[5]),
                numberFraction: parseFloat(split[6]),
                fiveMarker: split[7],
            };
        }
        const parseDisplayData = (split: any) => {
            return <DisplayConf>{
                decimals: parseFloat(split[0]),
                fraction: parseFloat(split[1]),
                revealAnswer: !!split[2],
                displayType: split.length > 2 ? <DisplayType>split[3] : undefined
            };
        }

        const tmp = <NlStimuli>{
             // stepAlternatives
            alternatives: splitProblemString[0] as number[],
             // correctValue
            answer: splitProblemString.length > 1 ? splitProblemString[1] as number : 0,
            // numberLineData
            line: parseNlData(splitProblemString.length > 2 ? splitProblemString[2] as any[] : [0.0,10.0,1.0,false,1.0,0.0,0.0,"5"]),
            // displayData
            display: parseDisplayData(splitProblemString.length > 3 ? splitProblemString[3] as any[] : [0,0,false,""]),
        };

        try {
            // How come we had such untyped code..? The Decimals property was often incorrectly null, detect and set it here
            // stepLength, decimals
            if (tmp.line.step > 0 && tmp.line.step < 1 && tmp.line.numberDecimals == null) {
                tmp.line.numberDecimals = tmp.line.step < 0.1 ? 2 : 1;
                if (tmp.display.decimals == null) {
                    tmp.display.decimals = tmp.line.numberDecimals;
                }
            }
        } catch (err) { }

        return tmp;
    }
}