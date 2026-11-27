import { Rectangle } from "pixi.js";
import { DoLater } from "../../lib/DoLater";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { SignalX0 } from "../../logiclib/signals";
import { RevealEffect, RevealEffectType } from "../../ui/effects/ParticleExplosion";
import { ThemeButton } from "../../ui/ThemeButton";
import { ProblemState } from "../ProblemBase";
import { IDialogGenericData, DialogGeneric } from "./DialogGeneric";
// import { AnswerLogItem } from "./ProblemAlternatives";
import { ObjectUtils } from "../../logiclib/utils";
import { ServiceProvider } from "../../logiclib/serviceProvider";
import { AssetLoader } from "../../lib/AssetLoader";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";


export class ProblemVerbalBase extends ContainerBase {
    protected demoAnimation?: TouchAnimation;

    constructor(protected controller: AgnosticGameController) {
        super();
        this.controllerHookup(controller.signals);
    }

    dispose() {
        super.dispose();
        DoLater.removeAllObjectFunctions(this);
        this.controller.signals.addItems.removeByTarget(this);
        this.controller.signals.enable.removeByTarget(this);
        this.stopDemoAnimation();
    }

    async onStimuli() { }
    async onError() { }
    async onCorrect() { }

    onInput() {
        this.stopDemoAnimation();
    }

    // abstract onShowDemoAnimation(): void;
    // abstract controllerHookup(signals: GameSignalsPublicAgnostic): void;
    onShowDemoAnimation(): void {}
    protected controllerHookup(signals: GameSignalsPublicAgnostic): void {}

    stopDemoAnimation() {
        DoLater.clearCallsToFunction(this, this.onShowDemoAnimation);
        if (this.demoAnimation != null) {
            this.demoAnimation.dispose();
            this.demoAnimation = undefined;
        }
    }
}

export class XProblemBase extends ContainerBase {
    public assetsToLoad: string[] = [];

    public status:ProblemState = "NONE";
    public autoActivate: boolean = true;

    public idleDelay: number = 5;
    public level: number = 0;
    public type: string = "PROBLEM_BASE";
    public problemString: string = "";
    public playCorrectSound: boolean = true;

    public revealType: RevealEffectType = "MOVE_UP";
    public delayBeforeNext: number = 0.1;

    // protected result?: AnswerLogItem; // any;

    public answeredWrong = new SignalX0();
    public completedProblem = new SignalX0();

    public isDisposed = false;

    protected _inputEnabled: boolean = true;
    public set inputEnabled(value: boolean) { this._inputEnabled = value; }
    public get inputEnabled(): boolean { return this._inputEnabled; }

    protected problemRect = new Rectangle(100, 20, 600, 500); //0, 0, 100, 100);

    constructor() {
        super ();
        this.setDefaultPropertyValues();
    }

    public setDefaultPropertyValues() { }

    public overridePropertyValues(data:any) {
        // console.log("problem data:");
        // console.log(data);
        for (let iPropName in data) {
            if (this.hasOwnProperty(iPropName)) {
                if (typeof ((<any>this)[iPropName]) == "object") {
                    ObjectUtils.merge((<any>this)[iPropName], data[iPropName]); // Misc.mergeData
                } else {
                    (<any>this)[iPropName] = data[iPropName];
                }
            } else {
                console.log("No prop:"+iPropName+" in problem type:"+ (<any>this.constructor).name);
            }
        }

        // override problem string with url-parameter
        if (ServiceProvider.instance.urlParameters.get("problemstring")) {
            this.problemString = ServiceProvider.instance.urlParameters.get("problemstring") || "";
        }
    }

    public setStatus(newStatus:ProblemState) {
        this.status = newStatus;

        switch(newStatus) {
            case "INITIALIZE":
                this.onInit();
                break;
            case "PRELOAD":
                this.onPreLoad();
                break;
            case "ACTIVATE":
                this.onActivate();
                break;
            default:
                break;
        }
    }

    public onInit() { // this is called from phase after properties have been propagated
        if (this.problemString) {
        this.extractProblemString(this.problemString);
        }
        this.setStatus("PRELOAD");
    }

    public extractProblemString(problemString: string) { }

    public async onPreLoad() {
        // console.log("Preload!", this.assetsToLoad);
        await AssetLoader.preload(this.assetsToLoad);
        if (this.isDisposed) {
            return;
        }
        // console.log("preloadedd", this.assetsToLoad);
        // this.assetsToLoad.map(o => console.log("asda", o, AssetLoader.getAsset(o.split('/').reverse()[0])));
        this.addContent();
        this.show();
        if (this.autoActivate) {
            this.setStatus("ACTIVATE");
        }
    }

    public addContent () { }

    public show() {
        if (this.revealType != "NONE") {
            this.visible = false;
            new RevealEffect(this, 0, this.revealType);
        }
    }

    // this is called from phase after properties have been propagated
    public onActivate() { }

    public static centerItem(item: ContainerBase, problemRect: Rectangle) {
        const contentBounds = item.getLocalBounds();
        // console.log("centeritem", problemRect, contentBounds);
        contentBounds.x *= item.scale.x;
        contentBounds.width *= item.scale.x;
        contentBounds.y *= item.scale.y;
        contentBounds.height *= item.scale.y;
        item.position.x = problemRect.x + problemRect.width * 0.5 - contentBounds.width * 0.5 - contentBounds.x;
        item.position.y = problemRect.y + problemRect.height * 0.5 - contentBounds.height * 0.5 - contentBounds.y;
    }

    public centerItem(item: ContainerBase) {
        // if ((<any>item).updateTransform){ // TODO: text measurement check if this can be removed in later versions of pixi (1.6)
        //     (<any>item).updateTransform({});
        //             item.updateTransform({});
        // }
        ProblemStimuliResponseBase.centerItem(item, this.problemRect);
    }

    public clearAllDelayedActions() {
        DoLater.removeAllObjectFunctions(this);
    }

    public hide() {
        DoLater.removeAllObjectFunctions(this);
        this.hideComplete();
    }

    public hideComplete() {
        this.dispose();
    }

    public dispose() {
        this.answeredWrong.removeAll();
        this.completedProblem.removeAll();

        DoLater.removeAllObjectFunctions(this);

        this.isDisposed = true;
        super.dispose();
    }
}

export class ProblemStimuliResponseBase extends XProblemBase {
    public maxTime: number = 0;
    public useDoneButton: boolean = false;
    public correctBeforeNext: boolean = false;
    public errorCountBeforeContinue: number = 0;
    public showStimuliOnRetry: boolean = false;

    public doneButton?: BitmapButton;

    constructor() {
        super();
    }

    public async onPreLoad() {
        if (this.maxTime) {
            this.assetsToLoad.push("assets/ui/clock01.png");
        }
        await super.onPreLoad();
    }

    public setDefaultPropertyValues() {
        super.setDefaultPropertyValues();
        this.maxTime = 0;
        this.useDoneButton = false;
        this.correctBeforeNext = false;
        this.errorCountBeforeContinue = -1;
        this.showStimuliOnRetry = false;
    }

    public setStatus(newStatus: ProblemState) {
        this.status = newStatus;

        switch (newStatus) {
            case "INITIALIZE":
                this.onInit();
                break;
            case "PRELOAD":
                this.onPreLoad();
                break;
            case "ACTIVATE":
                this.onActivate();
                break;
            case "PRE_STIMULI":
                this.onPreStimuli();
                break;
            case "STIMULI":
                this.onStimuli();
                break;
            case "POST_STIMULI":
                this.onPostStimuli();
                break;
            case "PRE_RESPONSE":
                this.onPreResponse();
                break;
            case "RESPONSE":
                this.onResponse();
                break;
            case "POST_RESPONSE":
                this.onPostResponse();
                break;
            case "INACTIVATE":
                this.onInactivate();
                break;
            default:
                break;
        }
    }

    public onInit() {
        super.onInit();
    }

    public onActivate(t: any = null) {
        this.setStatus("PRE_STIMULI"); //TODO: add automatic instruction per state? delay next state until done
    }

    public onPreStimuli(t: any = null) {
        this.setStatus("STIMULI");
    }

    public async onStimuli(t: any = null) {
        // if (TestStatistics.instance.currentPhase) {
        //     TestStatistics.instance.currentPhase.registerStimuliStarted();
        // }
        this.setStatus("POST_STIMULI");
    }

    public onPostStimuli(t: any = null) {
        // if (TestStatistics.instance.currentPhase) {
        //     TestStatistics.instance.currentPhase.registerStimuliEnded();
        // }
        this.setStatus("PRE_RESPONSE");
    }

    public onPreResponse(t: any = null) {
        this.setStatus("RESPONSE");
    }

    public onResponse(t: any = null) {
        // if (TestStatistics.instance.currentPhase) {
        //     TestStatistics.instance.currentPhase.registerUserInputAllowed();
        // }
        this.inputEnabled = true;
        this.delayIdle();
        if (this.doneButton) {
            this.doneButton.enabled = true;
        }
        if (this.maxTime > 0) {
            new DoLater(this, this.onTimeOut, this.maxTime);
        }
    }

    // public onInput() {
    //     console.log("onInput", this.status, this.getResult());
    //     if (this.status != "RESPONSE") return;

    //     this.result = this.getResult() || undefined;
    //     if (!this.useDoneButton) {
    //         if (this.result?.errorType != "INCOMPLETE") {
    //             this.setStatus("POST_RESPONSE");
    //         }
    //     } else {
    //         this.showDoneButton = this.result?.errorType != "INCOMPLETE";
    //     }
    // }

    // public getResult(): AnswerLogItem | null {
    //     return AnswerLogItem.create(<AnswerLogItem>{ correct: true });
    // }

    protected onPostResponse(t?: any) {
    //     var resultPromise;
    //     if (this.result == null) {
    //         const className = ((<any>this).constructor || {}).name;
    //         console.error("result is null (onPostResponse) class:" + className); // Logger.error
    //         this.result = AnswerLogItem.create(<AnswerLogItem>{ correct: false });
    //     }

    //     if (this.result.correct) {
    //         resultPromise = this.onCorrect();
    //     } else {
    //         resultPromise = this.onError();
    //     }

    //     resultPromise.then(() => {
    //         // if (!TestStatistics.instance.currentPhase) { //ExerciseScreen.isRunning && !(<ExerciseScreen>App.instance.currentPage).pr.currentPhase) {
    //         //     //Phase is over
    //         //     return;
    //         // }
    //         if (!this.isDisposed) {
    //             if (!this.result?.correct) {
    //                 // let continueToNext:Boolean = !this.correctBeforeNext; // check if ok to continue with wrong answer / no of tries
    //                 // if (this.errorCountBeforeContinue > -1 && this.errorCountBeforeContinue <= TestStatistics.instance.noOfIncorrectOnCurrent) {
    //                 //     continueToNext = true;
    //                 // }
    //                 // if (continueToNext == false) {
    //                 //     ProgVisualizerBase.instance.onShowProblemAgain().then(() => {
    //                 //         // if (!TestStatistics.instance.currentPhase) {
    //                 //         //     return;
    //                 //         // }
    //                 //         // TestStatistics.instance.currentPhase.clearResponse();
    //                 //         this.visible = true;
    //                 //         if (this.showStimuliOnRetry) {
    //                 //             this.setStatus("STIMULI");
    //                 //         } else {
    //                 //             this.setStatus("RESPONSE");
    //                 //         }
    //                 //         this.answeredWrong.dispatch(this);
    //                 //     });
    //                 //     return;
    //                 // }
    //             }
    //             this.onInactivate();
    //         }
    //     });
    }

    public async onCorrect() {
        this.stopIdle();
        await this.onCorrectResponse();
        // const problemResponsePromise = DoLater.delayedPromise(this, this.onCorrectResponse());
        //const progVisualiserPromise = ProgVisualizerBase.instance.onCorrectAnswer();
        //P.when(progVisualiserPromise, problemResponsePromise).then(function() { d.resolve(null) });
        //return d.promise();
    }

    public onCorrectResponse(): number {
        // this.updateStarOrigin();
        this.visible = false;
        return 0.1;
    }

    public async onError() {
        // const d = P.defer();
        this.stopIdle();
        //const problemResponsePromise = DoLater.delayedPromise(this, this.onErrorResponse());
        await this.onErrorResponse();

        // problemResponsePromise.then(() => {
        //const showAgain = this.correctBeforeNext || (this.errorCountBeforeContinue > 0 && TestStatistics.instance.noOfIncorrectOnCurrent < this.errorCountBeforeContinue);
        const showAgain = false;
        if (!showAgain) {
            this.visible = false;
        } else {
            this.inputEnabled = false;
        }

        //await ProgVisualizerBase.instance.onWrongAnswer();
        // ProgVisualizerBase.instance.onWrongAnswer().then(()=> {
        //     d.resolve(null)
        // });
        // });
        // return d.promise();
    }

    public onErrorResponse(): number {
        return 0.1;
    }

    public onInactivate(t: any = null) {
        this.completedProblem.dispatch();
    }

    public delayIdle(delayTime: number = 0, fixedTime: boolean = false) {
        this.stopIdle();

        if (delayTime == 0) {
            if (this.idleDelay > 0) {
                delayTime == this.idleDelay;
            }
        }

        const delay = Math.max(delayTime, this.idleDelay);
        if (this.parent) {
            new DoLater(this, this.onIdle, delay);
        }
    }

    public onIdle() { }

    public stopIdle() {
        DoLater.clearCallsToFunction(this, this.onIdle);
        DoLater.clearCallsToFunction(this, this.delayIdle);
    }

    public onTimeOut() {
        if (this.isDisposed) return;
    //     // if (!TestStatistics.instance.currentPhase) {
    //     //     return;
    //     // }
    //     // TestStatistics.instance.currentPhase.registerResponse(-1);
    //     this.result = AnswerLogItem.create({ correct: false, errorType: "TIMEOUT" }); // TestStatistics.instance.currentPhase.getAnswerLogItem();
    //     const inData: IDialogGenericData = {
    //         onClose: "NOTHING", closeButtonText: "next", image: "assets/ui/clock01.png", imageScale: 0.7
    //     };
    //     new DialogGeneric(inData, () => this.onPostResponse());
    }

    // public updateStarOrigin() {
    //     const problemRect = this.problemRect;
    //     StarAnimation.origin.x = problemRect.x + problemRect.width * 0.5;
    //     StarAnimation.origin.y = problemRect.y + problemRect.height * 0.5;
    // }
    public addContent() {
        super.addContent();

        if (this.useDoneButton) {
            this.addDoneButton();
            this.showDoneButton = false;
        }
    }

    static createDoneButton(targetRect: Rectangle, onClick: () => void) {
        const btn = new ThemeButton("next", true);
        btn.clicked.add(() => onClick());

        //Place the done button in the lower right corner of the problem rect
        btn.position.x = targetRect.x + targetRect.width - btn.width - 10;
        btn.position.y = targetRect.y + targetRect.height - btn.height - 10;
        return btn;
    }

    //Done button
    private addDoneButton() {
        this.doneButton = ProblemStimuliResponseBase.createDoneButton(this.problemRect, () => {
            // TestStatistics.instance.currentPhase.registerResponse(-1);
            // this.result = this.getResult() || undefined;
            // if (this.result?.errorType != "INCOMPLETE") {
            //     this.setStatus("POST_RESPONSE");
            // }
        });
        this.addChild(this.doneButton);
    }

    public set showDoneButton(value: boolean) {
        if (this.doneButton) this.doneButton.visible = value;
    }

    public dispose() {
        this.status = "DISPOSE";
        // this.result = undefined;
        super.dispose();
    }
}
