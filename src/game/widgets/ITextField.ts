import { Point, Rectangle, TextStyle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { Tweener } from "../../lib/Tweener";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";
import { WMNumberButton } from "../wm/WMNumbersProblem";

export interface ITextField {
    get text(): string;
    set text(value: string);
}

export class TextField extends ContainerBase implements ITextField { //implements IInputWidget<number> {
    private background: Sprite9;
    private inputText: SimpleText;
    // private currentString = "";
    private inputWidth: number;

    constructor(private maxChars = 2, private inputHeight = 80, textStyle?: TextStyle) {
        super();

        this.inputWidth = inputHeight * 0.2 + inputHeight * 0.4 * maxChars;
        this.background = new Sprite9("inputFrame01.png", new Point(this.inputWidth, inputHeight), new Rectangle(20, 20, 91, 105));
        this.addChild(this.background);

        textStyle = textStyle || WMNumberButton.defaultTextStyle;
        this.inputText = new SimpleText(" ", textStyle); //{fontFamily: "OswaldBold", fontSize: "80px", fill:"white"}); //Styles.font_problemCharAnswer);
        this.addChild(this.inputText);
        this.centerText();
    }

    // get value(): number { return parseFloat(this.text); }
    // private submit = new SignalX1<number>();
    // get onSubmit(): SignalX1Public<number> { return this.submit.consumer; }

    // addChar(char: string) {
    //     if (char == "delete") {
    //         if (this.currentString != "") {
    //             this.currentString = this.currentString.substr(0, this.currentString.length - 1);
    //             this.text = this.currentString;

    //             if (this.parent) {
    //                 const cloud = new CloudEffect();
    //                 cloud.position.x = this.position.x
    //                 cloud.position.y = this.position.y + this.inputHeight * 0.5;
    //                 this.parent.addChild(cloud);
    //             }
    //         }
    //         return;
    //     }

    //     if (this.currentString.length == this.maxChars) {
    //         this.clear();
    //     }
    //     this.currentString += char;
    //     this.text = this.currentString;
    //     this.inputText.alpha = 1;
    //     Tweener.removeTweens(this.inputText);
    // }

    // showHint() {
    //     if (this.currentString == "") {
    //         this.inputText.alpha = 0;
    //         Tweener.addTween(this.inputText, { time:0.3, alpha:0.2 });
    //         this.text = this.correct;
    //     }
    // }

    clear() {
        // this.currentString = "";
        this.text = ""; //this.currentString;

        if (this.parent) {
            const cloud = new CloudEffect();
            this.parent.addChild(cloud);
            cloud.position.x = this.position.x + this.inputWidth * 0.5;
            cloud.position.y = this.position.y + this.inputHeight * 0.5;
        }
    }

    set text(value: string) {
        if (value.length == this.inputText.text.length - 1) {
            if (value == this.inputText.text.substring(0, value.length)) {
                const cloud = new CloudEffect();
                cloud.position.x = this.position.x
                cloud.position.y = this.position.y + this.inputHeight * 0.5;
                if (this.parent) this.parent.addChild(cloud);
            }
        } else if (value.length > this.maxChars) {
            value = value.substring(value.length - this.maxChars, value.length);
        }
        this.inputText.text = value;
        this.centerText();
    }

    get text() { return this.inputText.text; }

    private centerText() {
        this.inputText.position.x = this.inputWidth * 0.5 - this.inputText.width * 0.5;
        this.inputText.position.y = this.inputHeight * 0.55 - this.inputText.height * 0.5;
    }
}
