import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ButtonsInputWidget, IInputWidget, SecretTextField } from "./KeypadWidget";
import { SignalX1, SignalX1Public } from "../../logiclib/signals";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { HList } from "../../lib/graphics/ui/HList";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { WMNumberButton } from "../wm/WMNumbersProblem";
import { ArrayUtils } from "../../logiclib/utils";
import { ITextField } from "./ITextField";

export class NumberWidget extends ButtonsInputWidget { // extends ContainerBase implements IInputWidget<number> { //ResponseItemBase
    // private buttons: BitmapButton[] = [];
    constructor(textField?: ITextField) { //texts?: string[], private textField?: ITextField) {
        super(textField);
    }

    protected createButtons(): void {
        this.textField = this.textField || new SecretTextField("");
        const buttonContainer = new HList(5);
        const texts = ArrayUtils.range(0, 9).map(o => `${o}`).concat([this.specialChars.back, this.specialChars.submit]);
        this.buttons = texts.map(txt => {
            const button = new WMNumberButton(txt, txt, undefined, { x: 60, y: 100 }); // this.createNumberButton(txt); // button.id = txt;
            button.clicked.add(() => {
                this.onKey(txt);
            }, this);
            return button;
        });

        for (const o of this.buttons)
            buttonContainer.addChild(o);

        this.addChild(buttonContainer);
    }

    // createNumberButton(text: string): BitmapButton {
    //     var standardTexture;
    //     var hiliteTexture;
    //     if (text == "delete") {
    //         standardTexture = AssetLoader.getAsset("dragitems_delete.png");
    //         hiliteTexture = standardTexture;
    //     } else {
    //         text = TextRenderComponent.getString(text).toUpperCase();

    //         const renderComp = new TextRenderComponent();
    //         renderComp.outsideBuffer = 0;
    //         renderComp.invisibleBuffer = 2;
    //         renderComp.roundness = 10;
    //         renderComp.fixedWidth = 60;
    //         renderComp.fixedHeight = 80;
    //         renderComp.backgroundColor = 0xFFFFFF;
    //         renderComp.textColor = 0x000000;
    //         renderComp.backgroundAlpha = 1;
    //         if (text.length < 2) {
    //             renderComp.style = Styles.font_problemNumberButtons;
    //         } else {
    //             renderComp.style = Styles.font_problemNumberButtonsDouble;
    //         }
    //         renderComp.fontOffsetY = -2;
    //         renderComp.backgroundBitmap = "buttonFrame03.png";
    //         renderComp.backgroundRect = new Rectangle(14,14, 1,1);
    //         renderComp.text = text;
    //         standardTexture = renderComp.getRendered();

    //         if (text.length < 2) {
    //             renderComp.style = Styles.font_problemNumberButtonsHilite;
    //         } else {
    //             renderComp.style = Styles.font_problemNumberButtonsDoubleHilite;
    //         }
    //         hiliteTexture = renderComp.getRendered();
    //     }

    //     const button = new BitmapButton(standardTexture, standardTexture, hiliteTexture, null);
    //     // button.clickSounds = ["input_button_1", "input_button_2", "input_button_3", "input_button_4"];
    //     return button;
    // }

    private handAnimation?: TouchAnimation;
    createCorrectAnimation(correct: string) {
        const demoAnim = new TouchAnimation();
        this.handAnimation = demoAnim;

        demoAnim.addSetPositionCommand(this.position.x + this.width * 0.3, this.position.y -75);

        for (const c of correct) {
            const target = this.getButtonWithChar(c);
            if (target) {
                demoAnim.addMoveToTargetCommand(target)
                    .addTouchCommand()
                    .addWaitCommand(0.3);
            }
        }
        const ok = this.getButtonWithChar(this.specialChars.submit);
        if (ok) {
            demoAnim.addMoveToTargetCommand(ok)
                .addTouchCommand();
        }
        return demoAnim;
    }

    stopDemoAnimation() {
        if (!this.handAnimation) return;
        this.handAnimation.dispose();
        this.handAnimation = undefined;
    }

    private getButtonWithChar(char: string) { return this.buttons.find(o => o.id.toLowerCase() == char.toLowerCase()); }

    dispose() {
        super.dispose();
        this.stopDemoAnimation();
    }
}
