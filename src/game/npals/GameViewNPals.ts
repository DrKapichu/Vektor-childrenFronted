import { Point, Rectangle, TextStyle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { GameViewWithController } from "../GameViewWithController";
import { Settings } from "../../Settings";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { DraggableNPalsBar } from "./DraggableNPalsBar";
import { App } from "../../App";
import { NPalsBarCreatorNew } from "./NPalsBarCreator";
import { AssetLoader } from "../../lib/AssetLoader";
import { NPalsController, NPalsItemBase, NPalsStimuliItem } from "../../logiclib/controllers/npalsController";
import { NPalsQuestionArea } from "./NPalsQuestionArea";
import { Tweener } from "../../lib/Tweener";
import { NPalsInstruction } from "./NPalsInstruction";
import { FadeInEffect } from "../../ui/effects/ParticleExplosion";
import { ProgressBar } from "../../ui/ProgressBar";
import { ThemeManager } from "../../ThemeManager";
import { StopwatchTimer } from "../StopwatchTimer";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { PhaseDataWrapper } from "../PhaseDataWrapper";
import { DoLater } from "../../lib/DoLater";

export class GameViewNPals extends GameViewWithController {
    private bg = new ContainerBase();
    private alternatives: DraggableNPalsBar[] = [];
    private alternativesRect = new Rectangle();
    private questionsArea?: NPalsQuestionArea;
    private numConsecutiveErrors = 0;

     // TODO: these should be independent of game - it's a ProgressVisualizer concern
    private timerWithProgressBar: StopwatchTimer;
    private progressBar: ProgressBar
    private totalTimeSeconds: number = 0;
    private currentStimuli?: NPalsStimuliItem;

    constructor(phaseData: PhaseDataWrapper) {
        super(phaseData);

        this.progressBar = ThemeManager.theme.createProgressBar(400, 20, 0, 1, 1);
        this.progressBar.position = { x: 300, y: 20 };
        this.addChild(this.progressBar);
        this.timerWithProgressBar = new StopwatchTimer(val => this.progressBar.value = 1 - val, () => this.timesUp());
    }

    update(delta: number) {
        this.timerWithProgressBar.update();
    }

    private timesUp() {
        const ctrl = (this.controller as NPalsController);
        ctrl.timeUp();
    }

    protected controllerHookup() {
        this.controllerHookupMain();

        const signals = (this.controller as NPalsController).signals;

        signals.progressUpdate.add(arg => {
            this.totalTimeSeconds = arg.criteria.end.value
        });

        signals.addItems.add(async args => {
            this.alternatives.forEach(o => o.dispose());

            if (this.targetNumberIndicator) {
                this.targetNumberIndicator.text = `${args.stimuli.maxValue}`;
            }
            this.alternatives = args.alternatives.map(o => this.createAnswerAlternative(o));
            this.alternatives.forEach(o => this.addChild(o));

            if (!this.questionsArea) throw new Error("no questionarea");

            this.currentStimuli = args.stimuli;
            // console.log("asdew", args.stimuli.problemIndex, args.stimuli.totalItemCount, args.stimuli.maxTime);
            const estTotalTime = args.stimuli.totalItemCount * args.stimuli.maxTime;
            //console.log("estTot", estTotalTime, this.totalTime);
            this.timerWithProgressBar.estimatedTotalTime = this.totalTimeSeconds > 0 ? this.totalTimeSeconds : estTotalTime;

            this.questionsArea && this.questionsArea.createQuestion(args.stimuli);
            this.timerWithProgressBar.start();

            if (args.stimuli.showInstructions == true) {
                await DoLater.delay(500);
                await this.showInstructions();
            }
            // this.addChild(new ProblemNPals(this.controller as NPalsController, args.stimuli));
        });

        signals.responseAnalyzed.add(args => {
            const answer = this.answer;
            if (!answer) throw new Error("No answer");
            if (this.isDisposed) return;
            if (!this.questionsArea) throw new Error("No qarea");;
            const targetPosition = this.questionsArea.targetPosition;

            const onAnimationComplete = args.correct
                ? () => {
                    this.numConsecutiveErrors = 0;
                    this.questionsArea && this.questionsArea.fillQuestion();

                    answer.position = answer.origin.clone();
                    const effect = new FadeInEffect(answer, 0, "FADE_IN", false);
                    // this.progVisualizer && this.progVisualizer.onCorrectAnswer()
                    Promise.allSettled([effect.completePromise()]).then(() => {
                        this.timerWithProgressBar.stop();
                        this.controller.start();
                        // onComplete && onComplete();
                        // this.triggerComplete();
                    });
                }
                : () => {
                    answer.vibrate(0, () => {
                        const positionResetDone = new Promise<void>((res, rej) => {
                            answer.resetPosition(0, () => {
                                res();
                            });
                        });
                        Promise.allSettled([this.progVisualizer && this.progVisualizer.postResponse(false, false), positionResetDone]).then(() => {
                            // TODO: don't start next until this one was solved
                            // TODO: controller's or view's responsibility?
                            if (++this.numConsecutiveErrors > 2) {
                                const correctAlt = this.alternatives.find(o => o.value == this.questionsArea?.currentQuestionItem?.value);
                                if (correctAlt) {
                                    this.alternativesLocked = true;
                                    const anim = new NPalsInstruction().createHintAnimation(targetPosition, correctAlt);
                                    anim.completed.add(() => {
                                        this.alternativesLocked = false;
                                    });
                                    this.addChild(anim);
                                }
                            } else {
                                this.alternativesLocked = false;
                            }
                        })
                    });
                }
            const answerinterpolateToQuestionTime = 0.5;

            Tweener.addTween(answer.position, {
                x: targetPosition.x,
                y: targetPosition.y - (args.correct ? 0 : answer.height),
                time: answerinterpolateToQuestionTime,
                onComplete: () => onAnimationComplete()
            });
        });
    }

    protected subInit() {
        this.assetsToLoad = ["exercises/tenpals/tenpals.json"];
    }

    protected loadComplete() {
        this.addContent();
        super.loadComplete();
    }

    protected async startTest() {
        super.startTest();
        await this.controller.start();
    }

    private addContent() {
        if (this.isDisposed) { return; }

        let problemRect = this.progVizOrThrow.problemRect;
        const targetRect = problemRect.clone();
        //scale the rect
        const areaScale = new Point(1, 0.8); 
        targetRect.width *= areaScale.x;
        targetRect.height *= areaScale.y;
        //recenter the rect
        targetRect.x -= (targetRect.width - problemRect.width) * 0.5;
        targetRect.y -= (targetRect.height - problemRect.height) * 0.5;

        targetRect.width *= 0.5;
        problemRect = targetRect.clone();
        const alternativesRect = targetRect.clone();
        alternativesRect.x += problemRect.width;

        const npalsBarBackground = AssetLoader.getAssetOrThrow("tenpal_background.png").data;
        const extraBorder = 32 * Settings.appScale;
        const bgSize = new Point(npalsBarBackground.frame.width + extraBorder,
        targetRect.height + npalsBarBackground.frame.height + extraBorder);

        this.addChild(this.bg);

        const bgFrames = [problemRect, alternativesRect]
            .map(rect => {
                const frame = new Sprite9("tenpal_background_frame.png", bgSize.clone(), new Rectangle(27, 27, 22, 22));
                frame.pivot = new Point(bgSize.x * 0.5, bgSize.y * 0.5);
                frame.position.x = rect.x + rect.width * 0.5;
                frame.position.y = rect.y + rect.height / 2;
                frame.alpha = 0.2;
                return frame;
            });
        bgFrames.forEach(o => this.addChild(o));

        const targetNumberIndicator = new SimpleText("", new TextStyle({ fontFamily: "Oswald Light", fontSize: "48px", fill:"white" }));
        targetNumberIndicator.anchor = new Point(0.5, 0);
        targetNumberIndicator.x = (alternativesRect.x - problemRect.x + alternativesRect.width) / 2 + problemRect.x;
        targetNumberIndicator.y = problemRect.y + problemRect.height * 0.5;
        this.bg.addChild(targetNumberIndicator);

        this.targetNumberIndicator = targetNumberIndicator;
        this.alternativesRect = alternativesRect;
        this.questionsArea = new NPalsQuestionArea(problemRect);
        this.addChild(this.questionsArea);
    }

    private targetNumberIndicator?: SimpleText;
    
    private createAnswerAlternative(item: NPalsItemBase) {
        const txs = new NPalsBarCreatorNew().createSnapshotsFromItem(item, false);
        const npalsAlternative = new DraggableNPalsBar(item.value, txs.standard, txs.selected);
        npalsAlternative.label = `NPalsBar_${item.value}`;

        npalsAlternative.dragFinished.add(alt => { if (alt) this.onAnswer(alt); });
        npalsAlternative.dragBegun.add(alt => { if (alt) this.onAlternativeSelected(alt); });

        npalsAlternative.position.x = this.alternativesRect.x + this.alternativesRect.width * 0.5;
        const tmpSteps = 1 + (item.maxValue === 5 ? 5 : Math.max(10, item.maxValue));
        const stepHeight = this.alternativesRect.height / tmpSteps;
        const yPos = item.maxValue - item.value - (0.5 * item.maxValue / 5);
        npalsAlternative.position.y = this.alternativesRect.height - stepHeight * (yPos);

        npalsAlternative.setOrigin(npalsAlternative.position);
        return npalsAlternative;
    }

    private onAlternativeSelected(answer: DraggableNPalsBar) {
        // TODO:
        // if ((<ProblemNPals>this.currentProblem) != null)
        //     (<ProblemNPals>this.currentProblem).stopHintAnimation();
        if (this.touchAnimation) {
            this.touchAnimation.stop();
            this.touchAnimation.dispose();
        }
        answer.stopTweens();
        this.addChild(answer);
    }

    private answer?: DraggableNPalsBar;
    private onAnswer(answer: DraggableNPalsBar) {
        //If there is no active question or the bar is not on the answer side of the scene, just ignore the answer
        if (answer.position.x > App.instance.rendererManager.stageWidth * 0.5) {
            answer.resetPosition();
            return;
        } else {
            this.alternativesLocked = true;
            this.answer = answer;
            (this.controller as NPalsController).click(`${answer.value}`);
        }
    }

    private set alternativesLocked(value: boolean) {
        this.alternatives.forEach((bar) => bar.locked = value);
    }

    private touchAnimation?: TouchAnimation;
    public async showInstructions() {
        const target = this.questionsArea?.targetPosition
        if (!target || !this.currentStimuli) return;

        this.alternativesLocked = true;

        this.touchAnimation = new TouchAnimation();
        this.touchAnimation.position = new Point(App.instance.rendererManager.stageWidth * 0.5, App.instance.rendererManager.stageHeight * 0.5);
        this.addChild(this.touchAnimation);

        const correctIndex = this.currentStimuli.value;
        const correctAlternative = this.alternatives[correctIndex];

        await this.touchAnimation
            .addMoveToTargetCommand(correctAlternative, 1)
            .addStartDrag(correctAlternative)
            .addMoveCommand(2, target.x, target.y)
            .addStopDrag()
            .startAsync();

        this.alternativesLocked = false;
        this.touchAnimation.dispose();
        this.touchAnimation = undefined;
    }
}
