import { Graphics, Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { Settings } from "../Settings";
import { ProgressBar } from "../ui/ProgressBar";
import { App } from "../App";
import { AssetDef } from "../lib/AssetLoader";
import { UpdateProgressArgs } from "../logiclib/controllers/gameController";
import { CriterionInfo, ExitPhaseResult } from "../logiclib/nswagclient";
import { ThemeManager } from "../ThemeManager";
import { VList } from "../lib/graphics/ui/VList";
import { Stopwatch } from "../lib/Stopwatch";
import { StopwatchTimer } from "./StopwatchTimer";

export class ProgressIndicatorType {
    public static END = <ProgressIndicatorType>(<any>"END");
    public static TARGET = <ProgressIndicatorType>(<any>"TARGET");
    public static FAIL = <ProgressIndicatorType>(<any>"FAIL");
    public static NONE = <ProgressIndicatorType>(<any>"NONE");
}

export type ChallengeStopReason = "FAIL" | "COMPLETE" | "CANCEL";
export type PhaseType = "TEST" | "GUIDE" | "MODEL";

export interface ProgVisualizer {
    get problemRect(): Rectangle;
    set progress(value: UpdateProgressArgs);

    prepare(type: PhaseType): Promise<void>;
    startChallenge(): Promise<void>;
    stopChallenge(reason: ChallengeStopReason, exitPhaseResult?: ExitPhaseResult): Promise<void>;
    beforeShowProblem(showSameAgain?: boolean): Promise<void>; // showSameAgain: when incorrect answer and "correctBeforeNext" == true
    postResponse(wasCorrect: boolean, finished: boolean): Promise<void>;
}

export abstract class ProgVisualizerBase extends ContainerBase implements ProgVisualizer {
    static starSpawnPosition: Point = new Point();
    problemRect: Rectangle = new Rectangle(0, 0, 0, 0);

    progressIndicatorType = ProgressIndicatorType.NONE;
    progressIndicator?: ProgressBar;
    private backgroundColorArea?: Graphics;

    constructor() {
        super();
    }

    get assets(): AssetDef[]  { return []; }

    protected endCriteriaData?: {[key: string]: CriterionInfo};
    init(endCriteriaData?: {[key: string]: CriterionInfo}) { //EndCriteriaData
        this.endCriteriaData = endCriteriaData;
        // console.log("endCriteriaData", this.endCriteriaData);
        this.addContent();
        this.setupProblemRect();
        this.setupProgressIndicator();
    }

    protected _progress: UpdateProgressArgs = { criteria: {} }; //  target: 0, end: 0, fail: 0
    get progress() { return this._progress; }
    set progress(value: UpdateProgressArgs) {
        this._progress = value;
        this.updateProgressIndicator();
    }

    addContent() {
        this.backgroundColorArea = new Graphics();
        this.addChild(this.backgroundColorArea);
        this.bgColor = 0x006a93;
    }

    protected setupProgressIndicator() {
        // if (this.progressIndicatorType != ProgressIndicatorType.NONE) { this.createDefaultProgressIndicator(); }
    }

    protected updateProgressIndicator() {
        // console.log("updateProgressIndicator", this.endCriteriaData, this._progress, this.progressIndicatorType);
        if (this.progressIndicator == null || this.endCriteriaData == null) return;

        let key = this.progressIndicatorType == ProgressIndicatorType.END ? "end"
            : (this.progressIndicatorType == ProgressIndicatorType.FAIL ? "fail"
            : (this.progressIndicatorType == ProgressIndicatorType.TARGET ? "target" : ""));

        let value = 0;
        if (this._progress.criteria[key]) {
            // console.log("asda", this._progress.criteria[key]);
            value = this._progress.criteria[key].value;
        } else {
            // console.log("xddd", this._progress.criteria[key]);
            value = this.endCriteriaData[key]?.value || 0;
        }
        this.progressIndicator.value = key == "target" ? value : 1 - value;

        // switch (this.progressIndicatorType) {
        //     case ProgressIndicatorType.END:
        //         this.progressIndicator.value = 1 - (this.endCriteriaData.end?.value || 0);
        //     case ProgressIndicatorType.FAIL:
        //         this.progressIndicator.value =  1 - (this.endCriteriaData.fail?.value || 0);
        //     case ProgressIndicatorType.TARGET:
        //         this.progressIndicator.value =  this.endCriteriaData.target?.value || 0;
        //     default:
        //         this.progressIndicator.value =  0;
        // }
    }

    private _bgColor = -1;
    private get bgColor(): number { return this._bgColor; }
    private set bgColor(value: number) { // TODO: refactor move these to separate progressVizualisor
        if (value == this._bgColor) return;
        this._bgColor = value;
        if (this.backgroundColorArea) {
            this.backgroundColorArea.clear();
            this.backgroundColorArea.fill({ color: this._bgColor });
            this.backgroundColorArea.rect(0, 0, App.instance.rendererManager.stageWidth, App.instance.rendererManager.stageHeight);
        }
    }

    protected setupProblemRect(heightReduction = 40) {
        const size = { x: App.instance.rendererManager.stageWidth, y: App.instance.rendererManager.stageHeight};
        // measurements // TODO: move this to metafor?
        const problemAreaWidth = size.x - Settings.defaultBuffer * 2;
        let problemAreaHeight = size.y - Settings.defaultBuffer * 2;

        if (this.progressIndicatorType != ProgressIndicatorType.NONE) {
            problemAreaHeight -= heightReduction;
        }

        this.problemRect = new Rectangle(
            size.x * 0.5 - problemAreaWidth * 0.5,
            size.y * 0.5 - problemAreaHeight * 0.5,
            problemAreaWidth,
            problemAreaHeight);
    }

    beforeShowProblem(showSameAgain?: boolean) { return new Promise<any>((res, rej) => res(null)); }
    postResponse(wasCorrect: boolean, finished: boolean) { return new Promise<any>((res, rej) => res(null)); }
    prepare(type: PhaseType) { return new Promise<any>((res, rej) => res(null)); }
    startChallenge() { return new Promise<any>((res, rej) => res(null)); }
    stopChallenge(reason: ChallengeStopReason) { return new Promise<any>((res, rej) => res(null)); }

    // onStarAnimation() { }

    // dispose() {
    //     // App.instance.updateManager.updated.remove(this.updateProgressIndicator, this);
    //     super.dispose();
    // }
}

export class EndCriteraBars extends ContainerBase {
    private bars: { [key: string]: ProgressBar } = {};
    private container: VList;
    private stopwatches: { [key: string]: StopwatchTimer } = {};
    private fullfilled: string[] = [];

    constructor(criteria: {[key: string]: CriterionInfo}, private onFulfilled: (key: string) => void) {
        super();

        this.container = new VList(10);
        this.addChild(this.container);
        this.label = "EndCriteria";
        for (const k of Object.keys(criteria)) {
            const d = criteria[k];
            if (d.type == "TIME") {
                // console.log(d);
                const timer = new StopwatchTimer(() => {});
                timer.estimatedTotalTime = d.value;
                this.stopwatches[k] = timer;
            }
            this.updateOrCreate(k, d);
        }
    }

    getTimerFraction(key: string) {
        const stopwatch = this.stopwatches[key];
        return stopwatch?.fractionComplete;
    }

    start() {
        for (const k of Object.keys(this.stopwatches)) {
            this.stopwatches[k].start();
        }
    }
    stop() {
        for (const k of Object.keys(this.stopwatches)) {
            this.stopwatches[k].stop();
        }
    }

    update(delta: number): void {
        for (const k of Object.keys(this.stopwatches)) {
            const stopwatch = this.stopwatches[k];
            stopwatch.update();
            this.bars[k].value = stopwatch.fractionComplete;
            if (stopwatch.fractionComplete >= 1) {
                if (this.fullfilled.indexOf(k) < 0) {
                    this.fullfilled.push(k);
                    if (this.onFulfilled) this.onFulfilled(k);
                }
            }
        }
    }

    private updateOrCreate(key: string, info: CriterionInfo) {
        let pi = this.bars[key];
        if (pi == null) {
            pi = ThemeManager.theme.createProgressBar(200, 20, 0, 1, 0);
            pi.label = key;
            //pi.position = { x: 0, y: pi.height };
            this.bars[key] = pi;
            this.container.addChild(pi);
        }
        const newVal = Math.min(1, Math.max(0, info.percentage));
        if (pi.value != newVal) {
            pi.value = newVal;
            //if (["target", "fail"].indexOf(key) >= 0)
            console.log(key, info.value, newVal);
        }
        return pi;
    }

    set criteria(c: {[key: string]: CriterionInfo}) {
        for (const k of Object.keys(c)) {
            this.updateOrCreate(k, c[k]);
        }
    }
}