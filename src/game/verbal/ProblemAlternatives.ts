import { Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { HList } from "../../lib/graphics/ui/HList";
import { VList } from "../../lib/graphics/ui/VList";
import { DoLater } from "../../lib/DoLater";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";
import { AlternativesDisplayObject } from "./AlternativesDisplayObject";
import { ProblemStimuliResponseBase, ProblemVerbalBase } from "./ProblemStimuliResponseBase";
import { IWord } from "./ProblemWordPicMemory";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { WordStimuliType } from "./SR";
import { ErrorEffect } from "../ErrorEffect";

export interface IAlternativesStimuli {
    target: IWord;

    alternatives: IWord[];

    correctIndices?: number[];
    showDemoAnimation?: boolean;
}

export class ProblemAlternatives extends ProblemVerbalBase { //ContainerBase
    private stimuliDefinition: IAlternativesStimuli;

    private alternativesGap: number = 10;
    private stimuliAlternativesGap: number = 20;

    private alternativesBackground: string = "buttonFrame03.png";
    private stimuliBackground: string = "dialogFrame01.png";
    // private correctAlternative?: ContainerBase;
    private problemRectBorder: number = 40;
    private alternatives: AlternativesDisplayObject[] = [];

    constructor(controller: AgnosticGameController) {
        super(controller);
        this.stimuliDefinition = {
            // stimuliTypes: ["WORD"],
            target: { text: "bil", image: "" },

            // alternativeDisplayTypes: ["WORD"],
            alternatives: ["fil", "bil", "sil"].map(o => ({ text: o, image: ""})),

            correctIndices: [1]
        };
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.addOnce(async args => {
            // filePath: "", showDemoAnimation: false, type: "READING_BUILDWORDS"
            if (!args?.stimuli) return;
            this.stimuliDefinition = args.stimuli;
            // await this.prepare();
            this.addContent();
            await DoLater.delay(700);
            this.onStimuli();

            // signals.addItems.removeByTarget(this); // TODO: signal addOnce instead? 
        }, this);
    }

    public extractProblemString(problemString: string) {
        const splittedProblemString = problemString.split("|");
        this.stimuliDefinition = {
            // stimuliTypes: splittedProblemString[0].split(",").map(o => o as WordStimuliType),
            target: { text: splittedProblemString[1].toLowerCase(), image: "" },

            // alternativeDisplayTypes: splittedProblemString[2].split(",").map(o => o as WordStimuliType),
            alternatives: splittedProblemString[3].toLowerCase().split(",").map(o => ({ text: o, image: ""})),

            correctIndices: splittedProblemString.length > 4 ? [parseFloat(splittedProblemString[4])] : []
        };
    }

    public async onPreLoad() {
        // const stimTypes = this.stimuliDefinition.stimuliTypes.concat(this.stimuliDefinition.alternativeDisplayTypes);
        const findAssets = (words: IWord[], stimTypes: WordStimuliType[]) => {
            if (stimTypes.indexOf("IMG") >= 0) {
                const toLoad = words.filter(o => o.image).map(o => `wordpic/large/${o.image}`).filter(o => o != null);
                //this.assetsToLoad = this.assetsToLoad.concat(toLoad);
            }
        };

        // findAssets([this.stimuliDefinition.stimuliWord], this.stimuliDefinition.stimuliTypes)
        // findAssets(this.stimuliDefinition.alternativeWords, this.stimuliDefinition.alternativeDisplayTypes)
        //this.assetsToLoad.push("assets/ui/buttons.json");
    }

    public async onStimuli() {
        this.target?.playSound();
        if (this.stimuliDefinition.showDemoAnimation) {
            this.onShowDemoAnimation();
        }
    }

    private problemRect = new Rectangle(100, 100, 800, 400);
    public addContent() {
        const contentContainer = new VList(this.stimuliAlternativesGap, "CENTER");

        contentContainer.addChild(this.addStimuliContent());
        contentContainer.addChild(this.addAlternatives());

        this.addChild(contentContainer);
        ProblemStimuliResponseBase.centerItem(contentContainer, this.problemRect);
    }

    private target?: AlternativesDisplayObject;
    addStimuliContent() {
        if (this.target) this.target.dispose();
        this.target = new AlternativesDisplayObject(this.stimuliDefinition.target, 0, this.stimuliBackground, true);
        this.target.addContent("SND");
        // this.stimuliDefinition.stimuliTypes.forEach(o => alternativesDisplayObject.addContent(o));
        return this.target;
    }

    async onError() {
        const correct = this.getCorrectAlternative();
        if (!correct) return;
        const secs = 0.7;
        new ErrorEffect(correct, secs);
        await DoLater.delay(secs * 1000);
    }

    addAlternatives() {
        const vlist = new VList(this.alternativesGap, "CENTER");

        let alternativesContainer: HList | null = null;

        let maxSize = new Point(0, 0);
        const alternatives: AlternativesDisplayObject[] = [];
        for (let i = 0; i < this.stimuliDefinition.alternatives.length; i++) {
            const alternativesDisplayObject = new AlternativesDisplayObject(this.stimuliDefinition.alternatives[i], 0, this.alternativesBackground);
            alternativesDisplayObject.addContent("WORD");
            // this.stimuliDefinition.alternativeDisplayTypes.forEach(o => alternativesDisplayObject.addContent(o));
            const clickComp = new ClickableBehavior(alternativesDisplayObject, alternativesDisplayObject);
            const f = (index: number) => {
                clickComp.clicked.add((caller) => {
                    // console.log("clicked alternative", index, caller);
                    this.controller.respond(`${index}`);
                    this.onInput();
                });
            };
            f(i);

            if (alternativesDisplayObject.backgroundSize) {
                if (maxSize.x < alternativesDisplayObject.backgroundSize.x) maxSize.x = alternativesDisplayObject.backgroundSize.x;
                if (maxSize.y < alternativesDisplayObject.backgroundSize.y) maxSize.y = alternativesDisplayObject.backgroundSize.y;
            }
            alternatives.push(alternativesDisplayObject);
        }
        for (let i = 0; i < alternatives.length; i++) {
            alternatives[i].backgroundSize = maxSize;
            alternatives[i].updateBackground();
        }
        this.alternatives = alternatives;
        // Calculates how many rows are required and distributes the alternatives evenly on the rows.
        const rowCount = Math.ceil((alternatives.length * alternatives[0].width + this.alternativesGap) / (this.problemRect.width - this.problemRectBorder * 2));
        const maxAlternativesPerRow = Math.ceil(alternatives.length / rowCount);
        for (let i = 0; i < alternatives.length; i++) {
            if (alternativesContainer == null || alternativesContainer.children.length % maxAlternativesPerRow == 0) {
                alternativesContainer = new HList(this.alternativesGap);
                vlist.addChild(alternativesContainer);
            }
            alternativesContainer.addChild(alternatives[i]);
        }
        vlist.updateLayout();
        return vlist;
    }

    private getCorrectAlternative() {
        if (!this.stimuliDefinition.correctIndices || this.stimuliDefinition.correctIndices.length == 0) return;
        console.log("correct?", this.stimuliDefinition.correctIndices);
        return this.alternatives[this.stimuliDefinition.correctIndices[0]];
    }

    onShowDemoAnimation() {
    	if (this.demoAnimation) return;
        const t = this.getCorrectAlternative();
        if (!t) return;

    	this.demoAnimation = new TouchAnimation();

    	ProblemStimuliResponseBase.centerItem(this.demoAnimation, this.problemRect);
    	this.addChild(this.demoAnimation);

    	this.demoAnimation.addWaitCommand(0.1)
            .addMoveToTargetCommand(t)
            .addWaitCommand(0.3)
            .addTouchCommand()
            .addWaitCommand(0.3)
            .start();
    }
}
