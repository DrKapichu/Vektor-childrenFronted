import { DoLater } from "../../lib/DoLater";
import { DragDropManager } from "../../lib/graphics/behaviors/DragDropManager";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { HList } from "../../lib/graphics/ui/HList";
import { VList } from "../../lib/graphics/ui/VList";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";
import { ServiceProvider } from "../../logiclib/serviceProvider";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { ErrorEffect } from "../ErrorEffect";
import { BuildWordsButton } from "./BuildWordsButton";
import { ProblemStimuliResponseBase, ProblemVerbalBase } from "./ProblemStimuliResponseBase";
import { BuildWordsDropArea } from "./BuildWordsDropArea";
import { StimuliWord } from "./StimuliWord";
import { AssetLoader } from "../../lib/AssetLoader";
import { Rectangle } from "pixi.js";
import { IWord } from "./ProblemWordPicMemory";
import { SoundButton } from "../../lib/graphics/ui/SoundButton";
import { ThemeButton } from "../../ui/ThemeButton";
import { WordStimuliType } from "./SR";

export interface IBuildWordsStimuli {
    stimuliType: WordStimuliType;
    target: IWord;
    alternatives: string[];
    showDemoAnimation?: boolean;
}

export class ProblemBuildWords extends ProblemVerbalBase {
    public playSoundsOnPickup: boolean = false;

    private defaultGapWidth = 10;
    private vListGapWidth = 40;
    private dropRadius: number = 80;

    private stimuliDefinition: IBuildWordsStimuli;

    private solutionAreas: BuildWordsDropArea[] = [];
    private alternativeButtons: BuildWordsButton[] = [];

    private dragDropManager?: DragDropManager;
    private problemContent?: VList;

    public constructor(controller: AgnosticGameController) {
        super(controller);
        this.stimuliDefinition = {
            stimuliType: "WORD",
            target: { text: "a" },
            alternatives: ["a", "b"],
        };
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.addOnce(async args => {
            if (!args?.stimuli) return;
            this.stimuliDefinition = {
                stimuliType: args.stimuli.mode,
                target: args.stimuli.target,
                alternatives: args.stimuli.alternatives
            };
            await this.prepare();
            this.addContent();
            
            if (this.stimuliDefinition.stimuliType == "SND") {
                this.playStimuliSound();
            }

            this.stimuliDefinition.showDemoAnimation = true; // TODO: temp for test
            if (this.stimuliDefinition.showDemoAnimation) {
                this.showDemoAnimation();
            }
            // signals.addItems.removeByTarget(this);
        }, this);
        signals.enable.add(arg => { this.alternativesEnabled = arg.value; return; }, this);
    }

    private async prepare() {
        if (this.stimuliDefinition.stimuliType == "IMG") {
            const w = new StimuliWord(this.stimuliDefinition.target);
            const imageNames = [w.imageLodPath(), "assets/ui/buttons.json"]; // w.imageLodPath() `${this.stimuliDefinition.target.image!}`
            await AssetLoader.preload(imageNames);
        }
    }

    private getResult() {
        if (this.dragDropManager == null) {
            console.warn("no ddm");
            return { correct: false, complete: false };
        }
        if (!this.dragDropManager.isFilled) {
            // console.log("INCOMPLETE");
            return { correct: false, complete: false }; // INCOMPLETE
        }

        const correct = this.dragDropManager.compareAnswer(
            (current, i) => {
                const alt = (<BuildWordsButton>current.content[0].parent).alternativeString;
                const corr = this.stimuliDefinition.target.text[i];
                const same = alt.localeCompare(corr, undefined, { sensitivity: 'accent'}) == 0;
                return same;
            });
        return { correct: correct, complete: true };
    }

    async onError() {
        // for (let i = 0; i < this.stimuliDefinition.target.text.length; i++) {
        //     const dropArea = this.solutionAreas[i].dropAreaComponent;
        //     const content = dropArea.content[0];
        //     // if (!content?.manager) console.log("asdsa", dropArea, content);
        //     if (content?.manager && (<any>content?.manager)?.alternativeString != this.stimuliDefinition.target.text[i]) {
        //         new ErrorEffect((<ContainerBase>this.solutionAreas[i].dropAreaComponent.content[0].parent).children[0]);
        //         new DoLater(this, (() => {
        //             const currentIndex = i;
        //             return () => {
        //                 this.solutionAreas[currentIndex].dropAreaComponent.popContent();
        //             };
        //         })(), 0.7);
        //     }
        // }
    }

    private doneButton?: ThemeButton;
    addContent() {
        this.dragDropManager = new DragDropManager(this);

        this.problemContent = new VList(this.vListGapWidth, "CENTER");
        this.addChild(this.problemContent);

        if (this.stimuliDefinition.stimuliType == "SND") {
            this.addStimuliSoundButton();
        } else if (this.stimuliDefinition.stimuliType == "IMG") {
            this.addStimuliImage();
        }

        const problemRect = new Rectangle(100, 70, 800, 500);
        this.addSolutionArea();
        this.addAlternatives();
        this.alternativesEnabled = false;

        this.doneButton = ProblemStimuliResponseBase.createDoneButton(problemRect, () => {
            const r = this.getResult();
            if (r.correct) {
                this.sendResponse();
            } else {
                this.sendResponse();
                if (!this.dragDropManager) return;
                const mapped = this.dragDropManager?.dropAreas
                    .map((o, i) => ({ expected: this.stimuliDefinition.target.text[i], area: o, dropped: <BuildWordsButton>o.content[0]?.parent }))
                    .map(o => ({...o, actual: o.dropped?.alternativeString}))
                    .map(o => ({...o, correct: o.expected == o.actual}));
                const incorrect = mapped.filter(o => !o.correct);
                for (const item of incorrect) {
                    item.area.content[0].resetPosition();
                }
            }
        });
        this.doneButton.y += 100;
        this.doneButton.enabled = false;
        this.addChild(this.doneButton);

        ProblemStimuliResponseBase.centerItem(this.problemContent, problemRect);
    }

    private playAgainButton?: SoundButton;
    private addStimuliSoundButton() {
        if (this.problemContent == null) return;
        this.playAgainButton = new SoundButton("bubbleButton01.png");
        this.playAgainButton.getSoundFile = () => this.getSound();

        this.problemContent.addChild(this.playAgainButton);
    }

    private addStimuliImage() {
        if (this.problemContent == null) return;

        const sprite = new SimpleBitmap(new StimuliWord(this.stimuliDefinition.target).imageLodPath()); // this.stimuliDefinition.filePath
        const scale = 250 / Math.max(sprite.width, sprite.height);
        sprite.width *= scale;
        sprite.height *= scale;

        this.problemContent.addChild(sprite);
    }

    private addSolutionArea() {
        if (this.dragDropManager == null || this.problemContent == null) return;

        const answerRectanglesSorter = new HList(this.defaultGapWidth);

        for (let i = 0; i < this.stimuliDefinition.target.text.length; i++) {
            const answerArea = new BuildWordsDropArea(this.dropRadius);
            answerRectanglesSorter.addChild(answerArea);
            this.dragDropManager.addDropArea(answerArea.dropAreaComponent);
            this.solutionAreas.push(answerArea);
            answerArea.dropAreaComponent.onDrop.add(bh => {
                // console.log("asd", bh.content.map(o => o.parent.label));
                if (bh.content.length > 1) {
                    bh.content[0].resetPosition();
                }
            });
        }

        this.dragDropManager.contentUpdated.add(() => {
            const r = this.getResult();
            // console.log("ress", r);
            if (this.doneButton) this.doneButton.enabled = r.complete == true;
            if (r.correct == true) {
                if (this.doneButton == null) {
                    // no doneButton - respond automatically when we got it right
                    this.sendResponse();
                }
            }
        });
        answerRectanglesSorter.autoUpdate = false;
        this.problemContent.addChild(answerRectanglesSorter);
    }

    private sendResponse() {
        const word = this.dragDropManager?.dropAreas.map(o => o.content[0]?.parent.label).join("") || "";
        this.controller.respond(word);
    }

    private addAlternatives() {
        if (this.dragDropManager == null || this.problemContent == null) return;

        const alternativesGraphics = new HList(this.defaultGapWidth);

        let correctAlternatives = this.stimuliDefinition.target.text.split('');
        // ensure all correct alternatives are present:
        const alternatives = this.stimuliDefinition.alternatives.concat(correctAlternatives.filter(o => correctAlternatives.indexOf(o) < 0));

        // console.log("asd", this.stimuliDefinition.alternativeStrings);
        alternatives.forEach((char, i) => {
            //Todo: Get button type from training plan in problem generator.
            const buttonType = "drag"; // "BTN_CLICK" | "BTN_DRAG"
            const alternativeButton = new BuildWordsButton(char, buttonType);
            alternativeButton.label = char;
            alternativesGraphics.addChild(alternativeButton);
            // if (buttonType == "click") {
            //     if (alternativeButton.clickableComponent) {
            //         alternativeButton.clickableComponent.clicked.add(() => { this.disableHintAnimation(); });
            //     }
            // } else {
            if (alternativeButton.draggableComponent) {
                alternativeButton.draggableComponent.originPosition = alternativeButton.position.clone();
                //Todo: Pickup/dropSound?
                // alternativeButton.draggableComponent.dragStarted.add(() => { // (() => {
                //     console.log("drag", char);
                //     return new Promise<void>((res, rej) => {
                //         this.disableHintAnimation();
                //         if (this.playSoundsOnPickup) this.playStimuliSound(char);
                //         res();
                //     });
                //     // return () => { };
                // });//})());
                // console.log("asd", this.dragDropManager);
                this.dragDropManager!.addDraggable(alternativeButton.draggableComponent);
            }
            this.alternativeButtons.push(alternativeButton);
        });

        alternativesGraphics.autoUpdate = false;
        this.problemContent.addChild(alternativesGraphics);
    }

    private set alternativesEnabled(value: boolean) {
        this.alternativeButtons.forEach(o => o.interactive = value);
    }

    //Stimuli sound
    private getSound() { return StimuliWord.getSoundPath(this.stimuliDefinition.target); }
    private playStimuliSound() { //instructionSound: string) {
        if (this.playAgainButton) this.playAgainButton.play();
        else if (this.stimuliDefinition.target.sound)
            ServiceProvider.instance.audio.play(this.getSound()!, { category: "voice" }); // WordList.getWord(instructionSound).soundPath);
    }

    protected showDemoAnimation(targetIndex: number = 0) {
        this.stopDemoAnimation();
        const targetLetter = this.stimuliDefinition.target.text[targetIndex];
        const targetButton = this.alternativeButtons.filter(o => o.alternativeString == targetLetter)[0];
        if (!targetButton) return;
        // for (let i = 0; i < this.alternativeButtons.length;i++){
        //     if(this.alternativeButtons[i].alternativeString == targetLetter){
        //         targetButton = this.alternativeButtons[i];
        //         break;
        //     }
        // }
        this.demoAnimation = new TouchAnimation();
        ProblemStimuliResponseBase.centerItem(this.demoAnimation, new Rectangle(100, 100, 800, 500));
        this.addChild(this.demoAnimation);

        this.demoAnimation.addWaitCommand(0.1)
            .addMoveToTargetCommand(targetButton.graphicsComponent.sprite)
            .addWaitCommand(0.3)
            .addStartDrag(targetButton.graphicsComponent.sprite)
            .addWaitCommand(0.3)
            .addMoveToTargetCommand(this.solutionAreas[targetIndex])
            .addWaitCommand(0.3)
            .addStopDrag()
            // .completed.add(() => this.hintAnimation = null)
            .start();
    }
}
