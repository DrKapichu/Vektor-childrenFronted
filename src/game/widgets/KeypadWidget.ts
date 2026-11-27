import { App } from "../../App";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { HList } from "../../lib/graphics/ui/HList";
import { VList } from "../../lib/graphics/ui/VList";
import { SignalX1, SignalX1Public } from "../../logiclib/signals";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { WMNumberButton } from "../wm/WMNumbersProblem";
import { ITextField } from "./ITextField";

// export interface IInputWidgetBoxed {
//     get valueBoxed(): any;
// }

export interface IInputWidget<T> {
    get value(): T;
    get onSubmit(): SignalX1Public <T>;
}

export class SecretTextField implements ITextField {
    constructor(private txt = "") {

    }
    get text() { return this.txt; }
    set text(value: string) { this.txt = value; }
}

export abstract class ButtonsInputWidget extends ContainerBase implements IInputWidget<number> {
    get value(): number { return parseFloat(this.textField?.text ?? ""); }
    get onSubmit() { return this.signalSubmit.consumer; }
    protected signalSubmit: SignalX1<number> = new SignalX1<number>();

    protected specialChars = { back: "<", submit: "OK" };
    protected buttons: BitmapButton[] = [];

    constructor(protected textField?: ITextField) {
        super();
        this.label = "Input";

        App.instance.onKeyDown.add(e => this.onInputKeyPress(e), this);
        this.createButtons();
    }

    dispose(): void {
        super.dispose();
        App.instance.onKeyDown.removeByTarget(this);
    }

    protected onKey(str: string) {
        if (!this.textField) {
            return;
        }
        if (str == this.specialChars.back) {
            if (this.textField.text.length) this.textField.text = this.textField.text.substring(0, this.textField.text.length - 1);
        } else if (str.toLowerCase() == this.specialChars.submit.toLowerCase()) {
            this.dispatch();
        } else {
            this.textField.text += str;
        }
    }
    protected dispatch() {
        if (!this.textField) {
            return;
        }
        const parsed = parseFloat(this.textField.text);
        if (isNaN(parsed)) return;
        this.signalSubmit.dispatch(parsed);
    }

    protected onInputKeyPress(e: KeyboardEvent) {
        if (e.key == "Enter") {
            this.dispatch();
        } else if (e.key == "Backspace") {
            this.onKey(this.specialChars.back);
        } else {
            const number = parseFloat(e.key);
            if (`${number}` == e.key) {
                this.onKey(e.key);
            }
        }
    }
    protected abstract createButtons(): void;
}

export class KeypadWidget extends ButtonsInputWidget {
    constructor(textField?: ITextField) {
        super(textField);
    }

    protected createButtons() {
        const container = new VList(10, "MIN", 600);
        const tf = this.textField ? this.textField : new SecretTextField();
        this.textField = tf;

        this.buttons = [];
        const ao = [
            ["1", "2", "3"],
            ["4", "5", "6"],
            ["7", "8", "9"],
            [this.specialChars.back, "0", this.specialChars.submit]
        ];
        for (const r of ao) {
            const hl = new HList(10, "CENTER");
            container.addChild(hl);
            for (const c of r) {
                container.updateLayout();
                const btn = new WMNumberButton(`${c}`, `${c}`);
                hl.addChild(btn);
                this.buttons.push(btn);

                if (c === this.specialChars.submit) {
                    btn.clicked.add(() => this.dispatch());
                } else if (c == this.specialChars.back) {
                    btn.clicked.add(() => this.onKey(c));
                } else {
                    btn.clicked.add(() => this.onKey(`${c}`));
                }
            }
        }
        container.updateLayout();
        this.addChild(container);
    }

    private getButtonWithChar(char: string) {
        return this.buttons.find(o => o.label.toLowerCase() == char.toLowerCase());
    }

    createCorrectAnimation(correct: string) {
        const demoAnim = new TouchAnimation();
        demoAnim.addSetPositionCommand(this.position.x + this.width * 0.3, this.position.y -75);
        // demoAnim.addWaitCommand(0.1);

        for (const c of correct) {
            const target = c == "-" ? this.getButtonWithChar(this.specialChars.back) : this.getButtonWithChar(c);
            if (target) {
                demoAnim.addMoveToTargetCommand(target)
                    .addTouchCommand()
                    .addWaitCommand(0.1);
            }
        }
        const okButton = this.getButtonWithChar(this.specialChars.submit);
        if (okButton) {
            demoAnim.addMoveToTargetCommand(okButton)
                .addTouchCommand();
        }
        demoAnim.addWaitCommand(0.5);
        return demoAnim;
    }
}