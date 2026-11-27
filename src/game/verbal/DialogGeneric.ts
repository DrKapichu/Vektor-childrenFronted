import { TextStyle } from "pixi.js";
import { App } from "../../App";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { Settings } from "../../Settings";
import { DialogBase } from "../../ui/DialogBase";
import { ThemeButton } from "../../ui/ThemeButton";
import { ThemeText } from "../../ui/ThemeText";


export interface IDialogGenericData {
    title?: string;
    description?: string;
    image?: string;
    imageScale?: number;
    guideAnimation?: boolean;
    instructionId?: string;
    delay?: number;
    closeButtonText?: string;
    onClose?: "NEXT_PROBLEM" | "NEXT_TEST" | "NEXT_PHASE" | "START_CHALLENGE" | "NOTHING";
    footer?: string;
}

export class DialogGeneric extends DialogBase {
    public data: IDialogGenericData;
    public closeButton?: BitmapButton;
    public closeCallback?: Function;

    constructor(data: IDialogGenericData, closeCallback?: Function) {
        //TODO: onClose should be either one of pre-defined actions such as NEXT_PROBLEM, - OR - a callback
        //Don't know right now if this is a problem for auto-setting closeButtonText (next/start), will have to check training plans
        //  (NEXT_TEST not used from code, but may be in training plans)
        if (data.onClose == null) {
            data.onClose = "NEXT_PROBLEM";
        }
        if (data.closeButtonText == null) {
            data.closeButtonText = data.onClose == "NEXT_TEST" ? "next" : "start";
        }

        if (data.delay == null) {
            data.delay = 0;
        }

        super(data.delay, undefined, undefined, undefined, data.image ? [data.image] : undefined);

        this.data = data;
        this.closeCallback = closeCallback;
    }

    static font_ui_title = new TextStyle({ fontFamily: "OswaldBold", fill: "black", fontSize: "18px" });
    static font_ui_texts_centered = new TextStyle({ fontFamily: "OswaldRegular", fill: "black", fontSize: "18px" });
    static font_ui_footer = new TextStyle({ fontFamily: "OswaldRegular", fill: "white", fontSize: "16px" });

    addContent() {
        this.content.align = "CENTER";
        const appSize = { x: App.instance.rendererManager.stageWidth, y: App.instance.rendererManager.stageHeight };
        const maxWidth = Math.min(appSize.x * 0.7, 600);

        if (this.data.title) {
            const title = new ThemeText(this.data.title, DialogGeneric.font_ui_title, { maxWidth: maxWidth, upperCase: true });
            this.content.addChild(title);
        }
        if (this.data.image) { // TODO: support image
            const image = new SimpleBitmap(this.data.image);
            if (this.data.imageScale) {
                image.scale = this.data.imageScale;
            }
            this.content.addChild(image);
        }
        if (this.data.instructionId) {
            throw new Error("Instructions not implemented: " + this.data.instructionId);
            // if (!this.data.description) { this.data.description = InstructionsLib.getString(this.data.instructionId); }
            // new DoLater(this, this.startInstruction, 0);
        }

        if (this.data.description) {
            const description = new ThemeText(this.data.description, DialogGeneric.font_ui_texts_centered, { maxWidth: maxWidth });
            this.content.addChild(description);
        }
        this.closeButton = new ThemeButton(this.data.closeButtonText || "CLOSE", true);
        this.closeButton.clicked.add(this.onClose, this);
        this.content.addChild(this.closeButton);

        if (this.data.footer) {
            const footer = new ThemeText(this.data.footer, DialogGeneric.font_ui_footer, { maxWidth: maxWidth });
            footer.position.x = appSize.x * 0.5 - footer.width * 0.5;
            footer.position.y = appSize.y - footer.height - Settings.defaultBuffer;
            this.addChild(footer);
        }
    }

    // public startInstruction() {
    //     if (!this.data.instructionId) {
    //         return;
    //     }
    //     const instruction = SoundManager.instance.playVoiceOver(this.data.instructionId, 1, () => this.instructionDone());
    //     // if (WebAudio.Context.audioContext || !window.isPhonegap) {
    //     //     if (SoundManager.instance.voiceOverSound) {
    //     //         instruction = SoundManager.instance.voiceOverSound;
    //     //     }
    //     //     if (SoundManager.instance.constructor === SoundManager) {
    //     //         if (instruction.constructor === HTMLAudioElement) {
    //     //             (<HTMLAudioElement>instruction).addEventListener("error", () => this.closeButton.enabled = true);
    //     //         }
    //     //     }
    //     if (instruction) {
    //         instruction.settings = instruction.settings || {};
    //         instruction.settings.onError = () => { if (this.closeButton) this.closeButton.enabled = true; };
    //         if (this.closeButton) this.closeButton.enabled = false;
    //     }
    //     // }
    // }
    // private handAnimation: TouchAnimation;
    // public instructionDone(t: any = null) {
    //     DoLater.clearCallsToFunction(this, this.instructionDone);
    //     this.closeButton.enabled = true;
    //     if (this.data.guideAnimation) {
    //         var handAnimation = new TouchAnimation();
    //         this.handAnimation = handAnimation;
    //         this.addChild(handAnimation);
    //         handAnimation.position = new Point(Settings.appWidth * 0.5, Settings.appHeight * 0.75);
    //         handAnimation.addMoveToTargetCommand(this.closeButton, 1);
    //         handAnimation.addTouchCommand();
    //         handAnimation.addWaitCommand(1);
    //         handAnimation.start();
    //     }
    // }
    public onClose(t: any = null): void {
        // if(this.handAnimation) {
        //     this.handAnimation.dispose();
        //     this.handAnimation = null;
        // }
        if (this.closeCallback != null) {
            this.closeCallback();
        }

        this.hide();

        // const test = <ExerciseScreen>(<CognitionMattersApp>App.instance).currentPage;
        // if (test) {
        //     if (this.data.onClose == "NEXT_PROBLEM") {
        //         throw "DialogGeneric doesn't support " + this.data.onClose;
        //     } else if (this.data.onClose == "NEXT_PHASE" || this.data.onClose == "START_CHALLENGE") {
        //         test.getNextPhase();
        //     } else if (this.data.onClose == "NEXT_TEST") {
        //         test.leaveTest();
        //     }
        // }
    }

    public dispose() {
        // this.closeButton = null;
        this.closeCallback = undefined;

        // DoLater.clearCallsToFunction(this, this.startInstruction);
        // DoLater.clearCallsToFunction(this, this.instructionDone);
        super.dispose();
    }
}
