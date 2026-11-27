import { Container, Graphics, Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { RandomSeed } from "../../logiclib/utils";
import { IInputWidget } from "./KeypadWidget";
import { SignalX1, SignalX1Public } from "../../logiclib/signals";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";

export interface IStimuliRenderer {
    render(value: string): Container;
}

export class NumberComparisonRenderer implements IStimuliRenderer, IInputWidget<number> {
    constructor() {
        this.signalSubmit = new SignalX1<number>();
    }
    
    private signalSubmit: SignalX1<number>;
    get onSubmit() { return this.signalSubmit.consumer; }

    private _value: number = 0;
    get value(): number { return this._value; }

    render(value: string) {
        const seed = new RandomSeed(3);
        const alternativeSize = 150;
        const alternativeComponent = new ContainerBase();

        const backgroundImage = new Sprite9("buttonFrame03.png", new Point(alternativeSize, alternativeSize), new Rectangle(14, 14, 1, 1));
        alternativeComponent.addChild(backgroundImage);

        const type = value.split("_")[0];
        const val = parseInt(value.split("_")[1]);

        if (type == "DOT") {
            const dots = new Graphics();
            dots.fill("#000000");
            for (let j = 0; j < val; j++) {
                const pos = { x: alternativeSize * 0.7 / val * j, y: seed.nextNumber() * alternativeSize * 0.7 };
                dots.circle(pos.x, pos.y, alternativeSize * 0.08);
            }
            dots.fill();
            alternativeComponent.addChild(dots);
            const dotBounds = dots.getLocalBounds();
            dots.x = alternativeSize * 0.5 - dotBounds.width * 0.5 - dotBounds.x;
            dots.y = alternativeSize * 0.5 - dotBounds.height * 0.5 - dotBounds.y;
        } else {
            const text = new SimpleText(`${val}`, { fontFamily: "OswaldBold", fontSize: "80px", fill:"black"}); // Styles.font_problemAlternativesCandidate);
            text.x = alternativeSize * 0.5 - text.width * 0.5;
            text.y = alternativeSize * 0.5 - text.height * 0.5;
            alternativeComponent.addChild(text);
        }

        alternativeComponent.label = `${val}`;
        this._value = val;
        // alternativeComponent.onclick = () => {
        const clickBehaviour = new ClickableBehavior(alternativeComponent, alternativeComponent);
        clickBehaviour.clicked.add(() => {
            // this.lastClickedAlternativeComponent = alternativeComponent;
            this.signalSubmit.dispatch(val);
        }, this);
        // if (i === this.correct) {
        //     this.correctAlternativeComponent = alternativeComponent;
        // }
        return alternativeComponent;
    }
}