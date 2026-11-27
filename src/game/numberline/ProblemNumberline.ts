import { Graphics, Rectangle } from "pixi.js";
import { DraggableBarComponent } from "./DraggableBarComponent";
import { QuestionDisplay } from "./QuestionDisplay";
import { Settings } from "../../Settings";
import { RectangleUtils } from "../../utilsPixi";
import { ProblemBase } from "../ProblemBase";
import { ProgVisualizer } from "../ProgVisualizerBase";
import { Styles } from "./Styles";
import { NlStimuli, NumberlineController } from "../../logiclib/controllers/numberlineController";
import { TouchAnimation } from "../../ui/TouchAnimation";

export class ProblemNumberline extends ProblemBase {
    private numberline?: DraggableBarComponent;
    private mathProblemDisplay?: QuestionDisplay;

    // private stepAlternatives: number[] =[];
    public answer: number[] = [];
    public correctValue = 0;

    // public showDemoAnimation = false;
    private showHelpArrow = false;

    public helpArrow?: Graphics;

    private stimuliRect?: Rectangle;

    public set inputEnabled(value: boolean) {
        this.alpha = value ? 1 : 0.5;
        //super.inputEnabled = value; //TODO: whaaaa? Can't?
        this._inputEnabled = value;
        if (this.numberline) this.numberline.active = value;
    }

    constructor(private stimuli: NlStimuli, private controller: NumberlineController, private progViz?: ProgVisualizer) {
        super();
        this.addContent();

        if (this.showHelpArrow) { this.drawHelpArrow(); }
        if (this.stimuli.showDemoAnimation) { this.showDemoAnimation(); }
    }

    onInit(): void { }

    async handleResponseAnalysis(args: { finished: boolean, correct: boolean }) {
        // console.log("handleResponseAnalysis", args);
        if (!this.numberline) return;

        if (args.correct && !args.finished) {
            const response = this.numberline.currentValue;

            if (this.mathProblemDisplay) {
                this.mathProblemDisplay.updateX(response, this.numberline?.lastAcceptedValue || 0, this.correctValue);
            }
            this.numberline.lastAcceptedValue = response;
            this.numberline.upperHandle && this.numberline.upperHandle.setPosition(response, true);
            this.numberline.updateUnits();
        } else if (!args.correct) {
            await this.numberline.onError();
        }
        if (this.showHelpArrow) {
            this.drawHelpArrow();
        }
    }

    private addContent() {
        if (!this.stimuli) {
            this.stimuli = NumberlineController.extractProblemString("");
        }

        this.mathProblemDisplay = new QuestionDisplay(this.progViz?.problemRect.width || 100,
            this.stimuli.alternatives.slice(), // stepAlternatives
            this.stimuli.display.decimals, // displayData
            this.stimuli.display.fraction,
            this.stimuli.display.revealAnswer,
            this.stimuli.display.displayType);

        this.addChild(this.mathProblemDisplay);

        //Preserves aspect ratio
        const rect = this.progViz?.problemRect.clone() || new Rectangle(0, 0, 800, 100);

        const sideBuffer = 30;

        rect.x += sideBuffer;
        rect.width -= sideBuffer * 2;

        const marginLeft = 5;
        const marginRight = 35;
        this.numberline = new DraggableBarComponent(rect.width - marginRight - marginLeft, 60,
            this.stimuli.line.min, // numberLineData
            this.stimuli.line.max,
            this.stimuli.line.step,
            0, // this.stimuli.numberLineData.firstAlternativeFilled, //this.numberLineData[3], // firstAlternativeFilled
            this.stimuli.line.numberFrequency,
            this.stimuli.line.numberDecimals,
            this.stimuli.line.numberFraction,
            this.stimuli.line.fiveMarker);

        this.numberline.position.x = rect.x + marginLeft;
        this.numberline.position.y = rect.y + rect.height - this.numberline.getLocalBounds().height - Settings.defaultBuffer * 2 - 30;
        this.numberline.position.y -= 190;
        this.numberline.answered.add(pos => this.onResponseItemInput(pos));
        this.numberline.sameAnswer.add(pos => this.onResponseItemInput(pos));
        this.addChild(this.numberline);

        //rect.y += 100;
        rect.height -= this.numberline.height + 180;
        this.stimuliRect = rect;

        RectangleUtils.fitInRect(this.mathProblemDisplay, this.stimuliRect, "SIZE_DOWN");

        this.mathProblemDisplay.y = rect.y + rect.height / 2 - 30;
    }

    private showDemoAnimation() {
        if (!this.numberline || !this.numberline.upperHandle || !this.mathProblemDisplay) return;
        this.numberline.active = false;
        const demoAnim = new TouchAnimation();
        this.addChild(demoAnim);

        const answer = this.numberline.currentValue + this.mathProblemDisplay.nextUnsolved;
        const handleOffsetY = 50;
        const handle = this.numberline.upperHandle;
        demoAnim.addSetPositionCommand(this.numberline.position.x+60, this.numberline.position.y - 70)
            .addWaitCommand(0.5)
            .addMoveToTargetCommand(handle, 1)
            .addStartDrag(handle)
            .addMoveCommand(1, this.numberline.position.x + handle.calculateLinePosition(answer), this.numberline.position.y + this.numberline.lineHeight +handleOffsetY)
            .addStopDrag()
            .addWaitCommand(0.3);

        demoAnim.completed.add(() => { if (this.numberline) this.numberline.active = true; });
        demoAnim.start();
    }

    private drawHelpArrow() {
        if (!this.numberline || !this.numberline.upperHandle || !this.mathProblemDisplay) return;
        
        if (!this.helpArrow) {
            this.helpArrow = new Graphics();
            this.helpArrow.y = this.numberline.y + 57;
            this.helpArrow.x = this.numberline.x;
            this.addChild(this.helpArrow);
        }
        this.helpArrow.clear();

        const lineHeight = 3;
        const arrowSize = 7;
        const startX = this.numberline.upperHandle.calculateLinePosition(this.numberline.currentValue);
        const targetX = this.numberline.upperHandle.calculateLinePosition(this.numberline.currentValue + this.mathProblemDisplay.nextUnsolved);
        const arrowDirection = targetX > startX ? 1 : -1;
        this.helpArrow.fill({ color: Styles.helpLine.color, alpha: Styles.helpLine.alpha });
        this.helpArrow.moveTo(startX, -lineHeight*0.5);
        this.helpArrow.lineTo(targetX - arrowSize * arrowDirection, -lineHeight*0.5);
        this.helpArrow.lineTo(targetX - arrowSize * arrowDirection, -arrowSize);
        this.helpArrow.lineTo(targetX, 0 );
        this.helpArrow.lineTo(targetX - arrowSize * arrowDirection, arrowSize);
        this.helpArrow.lineTo(targetX - arrowSize * arrowDirection, lineHeight*0.5);
        this.helpArrow.lineTo(startX, lineHeight*0.5);
    }

    // private hideHelpArrow() {
    //     if (this.helpArrow) this.helpArrow.clear();
    // }

    private onResponseItemInput(pos: number) {
        this.controller.respond(pos).then(() => {
            //console.log("pb nl");
        });
    }

    // private finished() {
    //     if (!this.numberline || !this.mathProblemDisplay) throw new Error("missing");
    //     this.mathProblemDisplay.answer = this.correctValue;
    //     this.mathProblemDisplay.updateHilite(this.stimuli.stepAlternatives);
    //     if (this.stimuliRect) {
    //         RectangleUtils.fitInRect(this.mathProblemDisplay, this.stimuliRect, "SIZE_DOWN");
    //     } else {
    //         Logger.warn("no stimuliRect");
    //     }
    //     this.numberline.active = false;
    //     this.hideHelpArrow();
    // }

    // public getStarOrigin() { return this.mathProblemDisplay?.getStarOrigin(); }
}
