import { Point, Rectangle } from "pixi.js";
import { DoLater } from "../../lib/DoLater";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ServiceProvider } from "../../logiclib/serviceProvider";
import { ArrayUtils, RndUtils } from "../../logiclib/utils";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";
import { ErrorEffect } from "../ErrorEffect";
import { ProblemStimuliResponseBase, ProblemVerbalBase } from "./ProblemStimuliResponseBase";
import { GraphicsBehavior } from "./GraphicsBehavior";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";
import { IWord } from "./ProblemWordPicMemory";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { App } from "../../App";
import { SoundButton } from "../../lib/graphics/ui/SoundButton";
import { RectangleUtils } from "../../utilsPixi";
import { StimuliWord } from "./StimuliWord";

export interface IReadingCollectStimuli {
    alternatives: IWord[];
    width: number;
    height: number;

    // numberOfCorrectAlternatives: number;
    correctAlternative: IWord;
    showDemoAnimation?: boolean;
}

export class ProblemReadingCollect extends ProblemVerbalBase {
    private alternativeButtons: ContainerBase[] = [];
    private correctAnswers: number = 0;

    private stimuliDefinition: IReadingCollectStimuli;

    private soundButton?: SoundButton;

    // private instructionLength: number = 0;

    constructor(controller: AgnosticGameController) {
        super(controller);
        this.stimuliDefinition = {
            alternatives: [],
            width: 1,
            height: 1,
            // numberOfCorrectAlternatives: 1,

            correctAlternative: { text: "" },
            showDemoAnimation: false
        };
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.addOnce(async (args) => {
            const def = <IReadingCollectStimuli>(args.stimuli.item || args.stimuli) || this.stimuliDefinition;
            // await this.prepare(def);
            this.stimuliDefinition = def;
            this.addContent();
            this.onStimuli();

            // signals.addItems.removeByTarget(this);
        }, this);
    }

    async onStimuli() {
        await DoLater.delay(700);
        if (this.stimuliDefinition.showDemoAnimation == true) {
            this.onShowDemoAnimation();
        }

        // if (this.instructionLength > 0) {
        //     new DoLater(this, () => this.playSound(), this.instructionLength);
        // } else {
        this.playSound();
        // }
    }

    addContent() {
        const problemRect = new Rectangle(100, 100, 800, 500);

        this.soundButton = new SoundButton("bubbleButton01.png");
        this.soundButton.centerRegistrationPoint();
        this.soundButton.getSoundFile = () => this.getSoundFile();

        this.soundButton.position = RectangleUtils.getPoint(problemRect, { x: 0.5, y: 0.2});
        // this.soundButton.y = 100; this.soundButton.x = 300; //-this.soundButton.width * 0.5;
        this.addChild(this.soundButton);

        const content = new ContainerBase();
        this.addChild(content);

        const points = ArrayUtils.range(0, this.stimuliDefinition.alternatives.length)
                .map((o, i) => new Point(i % this.stimuliDefinition.width * 140, Math.floor(i / this.stimuliDefinition.width) * 120));
        // const points = RndUtils.randomize(points);

        const items = this.stimuliDefinition.alternatives.map((word, i) => {
            const itemDisplay = new ContainerBase();
            GraphicsBehavior.CreateNewGraphicsBehaviour(itemDisplay, { text: this.stimuliDefinition.alternatives[i].text });
            const clickedComp = new ClickableBehavior(itemDisplay, itemDisplay);
            clickedComp.clicked.add((caller, e) => this.onClick(itemDisplay, clickedComp));

            const targetPosition = points[i];

            itemDisplay.label = word.text;
            itemDisplay.position = targetPosition;
            return itemDisplay;
        });

        items.forEach(item => {
            this.alternativeButtons.push(item);
            content.addChild(item);
        });

        ProblemStimuliResponseBase.centerItem(content, problemRect);
    }

    private getSoundFile() {
        return StimuliWord.getSoundPath(this.stimuliDefinition.correctAlternative)!; //  `${this.stimuliDefinition.correctAlternative.text.length == 1 ? "reading_letters_" : "reading_words_"}${this.stimuliDefinition.correctAlternative.text}`;
    }
    private playSound() {
        if (this.soundButton) this.soundButton.play();
        else if (this.getSoundFile()) {
            ServiceProvider.instance.audio.play(this.getSoundFile(), { category: "voice" });
        }
    }

    onClick(item: ContainerBase, clcBh?: ClickableBehavior) {
        if (item.label == this.stimuliDefinition.correctAlternative.text) {
            this.correctAnswers++;

            if (clcBh != null) {
                clcBh.clicked.removeAll();
                //item.components.getComponentsOfType("ClickableBehavior")[0].clicked.removeAll();
            }
            item.alpha = 0.0;
            const cloud = new CloudEffect();
            cloud.x = item.x;
            cloud.y = item.y;
            if (item.parent) item.parent.addChild(cloud);

            const clickSounds = ["memory_1", "memory_2", "memory_3", "memory_4", "memory_5"];
            ServiceProvider.instance.audio.play(RndUtils.randomItem(clickSounds), { category: "fx", volume: 0.9 });
            if (this.correctAnswers >= 1) { // this.stimuliDefinition.numberOfCorrectAlternatives
                this.controller.respond(item.label);
                this.onInput();
            } else {
                this.controller.respond("false");
                this.onInput();
            }
        } else {
            const targetAnswer: string = item.label;
            ServiceProvider.instance.audio.play(targetAnswer, { category: "voice" });
            this.onInput();
            this.controller.respond(item.label);
        }
    }

    private getCorrectAlternative() {
        return this.alternativeButtons.find(o => o.label == this.stimuliDefinition.correctAlternative.text);
    }

    async onError() {
        const correct = this.getCorrectAlternative();
        if (!correct) return;
        const secs = 0.7;
        new ErrorEffect(correct, secs);
        await DoLater.delay(secs * 1000);
    }

    onShowDemoAnimation() { 
        const demoAnim = this.demoAnimation = new TouchAnimation();
        this.addChild(demoAnim);
        
        demoAnim.addSetPositionCommand(App.instance.stage.width * 0.25, App.instance.stage.height * 0.25)
            .addWaitCommand(1);
        const target = this.alternativeButtons.filter(o => o.label == this.stimuliDefinition.correctAlternative.text)[0];
        if (target) {
            demoAnim.addMoveToTargetCommand(target)
                .addTouchCommand();
        }
        demoAnim.addWaitCommand(0.3)
            .start();
    }
}
