import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { HList } from "../../lib/graphics/ui/HList";
import { Container, Graphics, Point } from "pixi.js";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { NumberlineFormattingHelpers } from "./NumberlineFormattingHelpers";
import { Instantiator, MathUtils } from "../../logiclib/utils";
import { Trigonometry } from "../../utilsPixi";
import { App } from "../../App";
import { Styles } from "./Styles";
import { AnimationEffectX } from "../AnimationEffectX";
import { DisplayType } from "../../logiclib/controllers/numberlineController";
import { FractionBox, FractionCircle, FractionLongBar, FractionPolygon, FractionShortBar, FractionVisualizer, FractionVerticalBar, FractionVisualizerConfig } from "./FractionVisualizer";

export class QuestionDisplay extends ContainerBase {
    public nextUnsolved = 0;
    private answer?: number;

    // private lastAnswered = -1;
    private dontHighlight = false;

    private container = new HList(15, "CENTER");
    private hiliteBox: Graphics;
    private hiliteList: boolean[] = [];
    private backgroundBox: Graphics;
    private unusedAlternatives: (number | null)[] = [];

    constructor(private maxWidth: number, private stepAlternatives: number[], private decimals: number, private fraction: number, private revealAnswer: boolean, private displayType?: DisplayType) {
        super();
        this.backgroundBox = new Graphics();
        this.addChild(this.backgroundBox);

        this.hiliteBox = new Graphics();
        this.addChild(this.hiliteBox);

        this.addChild(this.container);

        if (!this.stepAlternatives.length) throw new Error("No stepAlternatives");
        this.stepAlternatives = this.stepAlternatives.slice();
        this.unusedAlternatives = this.stepAlternatives.slice();
        this.updateHilite(); //stepAlternatives
    }

    public updateX(pos: number, lastAcceptedValue: number, correctValue: number) {
        const change = pos - lastAcceptedValue;
        const foundStepIndex = this.unusedAlternatives.findIndex(o => o == null ? false : MathUtils.approximately(change, o)); // stepAlternatives

        if (MathUtils.approximately(pos, correctValue)) { // Correct total sum
            const pop = this.unusedAlternatives.pop(); //
            if (pop == null) {
                // Logger.warn("stepAlternatives was empty");
            } else {
                this.stepAlternatives = [pop];
            }
        } else if (foundStepIndex > -1 && foundStepIndex < this.unusedAlternatives.length) {
            this.unusedAlternatives[foundStepIndex] = null;
        }
        this.updateHilite(foundStepIndex >= 0 ? foundStepIndex : undefined);
    }

    private updateHilite(lastAnsweredIndex?: number) {
        let firstUnused = this.unusedAlternatives.findIndex(o => o != null);
        // for (let i = this.stepAlternatives.length - 1; i > -1; i--) {
        //     if (MathUtils.approximately(this.stepAlternatives[i], this.remainingAlternatives[this.remainingAlternatives.length - 1])) {
        //         this.hiliteList[i] = false;
        //         firstUnused = i;
        //         // remainingAlternatives.pop();
        //     } else if (!this.hiliteList[i]) {
        //         this.hiliteList[i] = true;
        //         this.lastAnswered = i * 2;
        //     }
        // }
        //console.log("nl remaining", firstUnused, this.lastAnswered);

        // if (this.answer != null && !isNaN(this.answer) && this.revealAnswer) {
        //     // console.log("anw revans", this.answer, this.revealAnswer);
        //     this.lastAnswered = this.stepAlternatives.length * 2;
        //     for (let i = 0; i < this.hiliteList.length; i++)
        //         this.hiliteList[i] = true;
        //     firstUnused = this.stepAlternatives.length;
        // }
        this.updateText();

        this.nextUnsolved = this.stepAlternatives[firstUnused]; // used by demoCursor etc

        if (this.dontHighlight) return;

        let index = Math.min(firstUnused * 2, this.container.children.length - 1); // move hilite circle
        if (index >= this.container.children.length || index < 0) {
            //console.log(SceneGraph.debugTree(this.container));
            const warning = `index ${index} outside ${this.container.children.length} (${firstUnused} / ${this.stepAlternatives.length})`;
            console.log(warning, this.hiliteList);
            index = 0;
            //throw new Error(warning);
        }
        //Test if the current target is a sign character and not a number
        if ((<any>this.container.children[index]).text && /^\+$|^\-$|^\=$/g.test((<any>this.container.children[index]).text))
            index++;
        if (lastAnsweredIndex != null && (<any>this.container.children[lastAnsweredIndex]).text 
            && /^\+$|^\-$|^\=$/g.test((<any>this.container.children[lastAnsweredIndex]).text))
            lastAnsweredIndex++;

        const lastSymbol = this.container.children[index];
        const bounds = lastSymbol.getLocalBounds();
        this.hiliteBox.x = lastSymbol.position.x;
        this.hiliteBox.y = lastSymbol.position.y;
        this.hiliteBox.clear();
        this.hiliteBox.fill({ color: 0xffffff, alpha: 0.3 });
        this.hiliteBox.roundRect(bounds.x - 10, bounds.y - 10, bounds.width + 18, bounds.height + 18, 10);
        this.hiliteBox.fill();

        if (lastAnsweredIndex != null)
            new AnimationEffectX(this.container.children[lastAnsweredIndex]);
    }


    public updateText() {
        this.container.removeAllChildren();

        const renderNumber = (index: number, value: number, denominator: number, decimals: number, container: Container) => {
            const numerator = Math.round(value * denominator);
            const getFractionRenderer = (type?: DisplayType) => {
                switch (type) {
                    case "LONGBAR":
                        return FractionLongBar;
                    case "SHORTBAR":
                        return FractionShortBar;
                    case "VERTICALBAR":
                        return FractionVerticalBar;
                    case "CIRCLE":
                        return FractionCircle;
                    case "POLYGON":
                        return denominator < 3 ? FractionBox : FractionPolygon;
                    case "GRID":
                        return FractionBox;
                    default:
                        return null;
                }
            }
            const classConstructor = getFractionRenderer(this.displayType);
            if (classConstructor != null) {
                const renderer = Instantiator.i.instantiate(classConstructor, <FractionVisualizerConfig>{}) as FractionVisualizer;
                container.addChild(renderer.draw(numerator, denominator));
            } else {
                container.addChild(this.drawNumber(value, denominator, decimals, this.hiliteList[index]));
            }
        }

        if (!this.stepAlternatives.length) {
            throw new Error("No stepAlternatives (updateText)");
        }
        // if (this.stepAlternatives[0] < 0) // negative marker
        //     this.container.addChild(new SimpleText("-", Styles.assignment.font));
        // renderNumber(0, Math.abs(this.stepAlternatives[0]), this.fraction, this.decimals, this.container);

        for (let i = 0; i < this.stepAlternatives.length; i++) {
            if (this.stepAlternatives[i] < 0)
                this.container.addChild(new SimpleText("-", Styles.assignment.font));
            else if (i > 0)
                this.container.addChild(new SimpleText("+", Styles.assignment.font));

            renderNumber(i, Math.abs(this.stepAlternatives[i]), this.fraction, this.decimals, this.container);
        }
        if (!this.revealAnswer) return;

        this.container.addChild(new SimpleText("=", Styles.assignment.font));

        if (this.answer == null || isNaN(this.answer))
            this.container.addChild(new SimpleText("?", Styles.assignment.font));
        else
            renderNumber(1, this.answer, this.fraction, this.decimals, this.container);
    }

    public getStarOrigin() {
        const lastSymbol = this.container.children[this.container.children.length - 1];
        const bounds = lastSymbol.getLocalBounds();
        const globalPos = Trigonometry.localToGlobal(this, new Point(lastSymbol.x + bounds.width * 0.5, lastSymbol.y + bounds.height * 0.5));

        const renderScale = App.instance.rendererManager.stageScale;
        return new Point(globalPos.x / renderScale, globalPos.y / renderScale);
    }

    dispose() {
        super.dispose();
        this.hiliteBox.clear();
    }

    public drawNumber(value: number, denominator: number, decimals: number, hilited: boolean){
        const font = hilited ? Styles.assignment.fontWhite : Styles.assignment.font;
        const text = new SimpleText(NumberlineFormattingHelpers.getNumberString(value, decimals, denominator), font);
        text.alpha = hilited ? 0.7: 1;
        return text;
    }
}
