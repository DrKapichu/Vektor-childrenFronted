import { DialogBase } from "../ui/DialogBase";
import { InsetFrame } from "../lib/graphics/ui/InsetFrame";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { Checkbox } from "../ui/Checkbox";
import { ThemeButton } from "../ui/ThemeButton";
import { App } from "../App";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { TextInput } from "../ui/TextInput";
import { Bounds, getGlobalBounds, Graphics, Point, Ticker } from "pixi.js";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { Input } from "@pixi/ui";
import { DoLater } from "../lib/DoLater";

export class LoginDialog extends DialogBase {
    private defaultUserName: string;
    private loginButton?: ThemeButton;
    private inputElement?: Input;

    constructor(defaultUserName = "", private loginCallBack?: (username: string, saveUserName: boolean) => void) { //, private loginSettings: LoginSettings) {
        super();

        this.defaultUserName = defaultUserName;
    }

    protected addContent() {
        this.content.align = "MIN";
        const maxWidth = Math.min(App.instance.rendererManager.stageWidth * 0.7, 600);
        const showInputField = true; //this.loginSettings.showInputField;

        const title = new SimpleText(showInputField ? "Login" : "start", { fontFamily:"Oswald Regular", fontSize: "18px", fill:"black"}, true, maxWidth); //Styles.font_ui_title
        this.content.addChild(title);

        const placeholder = "";

        if (showInputField) {
            const margin = 5;
            const inputFrame = new InsetFrame(300, 45);
            this.content.addChild(inputFrame);

            const bg = new Graphics()
                .fill({ color: "white"})
                .rect(0, 0, inputFrame.width - margin * 2, inputFrame.height - margin * 2)
                .fill();

            const inp = new Input({
                bg: bg,
                placeholder: placeholder,
                // padding: { top: 11, right: 11, bottom: 11, left: 11 }
            });
            this.tickerHandle(inp);
            inp.onEnter.connect(txt => { this.onLogin(); });
            // inp.onChange.connect(txt => { if (key == "Enter") this.onLogin(); });
            inp.position = { x: margin, y: margin };
            inputFrame.addChild(inp);
            this.inputElement = inp;

            //this.configureViewportChange(this, inp);

            // this.inputElement = new TextInput({ width: inputFrame.width, preset: this.defaultUserName,
            //      placeholder, useUppercase: true, autoFocus: true, track: inputFrame, position: new Point(4, 4) });
            // this.inputElement.signals.add(key => { if (key == "Enter") this.onLogin(); });
            //this.resizeBinding = App.instance.rendererManager.resized.add(() => adjustInputElement());
        }

        const row = new ContainerBase();
        this.loginButton = new ThemeButton("login", true);
        this.loginButton.clicked.add(() => this.onLogin());
        row.addChild(this.loginButton);

        this.content.addChild(row);
        this.content.autoUpdate = false;

        // DoLater.delay(1).then(() => {
        //     this.adjustForOnScreenKeyboard(20, this, this.inputElement);
        // });
    }

    showComplete(): void {
        this.y = -250;
    }

    private tickerHandle(input: Input) {
        const anyInput: any = input;
        const org = anyInput.update.bind(input);// tickerUpdate
        anyInput.__cnt__tmp = 0;
        anyInput.update = (dt: number) => {
            if (anyInput.__cnt__tmp++ < 10) return;
            org(dt);
            anyInput.__cnt__tmp = 0;
        };
    }

    private adjustForOnScreenKeyboard(keyboardHeight: number, uiLayer: ContainerBase, input?: Input) {
        if (keyboardHeight > 0) {
            // Check if the currently focused element is inside PixiJS
            // PixiJS UI Input manages focus state internally or on its domInput
            let displacement = keyboardHeight;
            if (input) {
                const bounds = getGlobalBounds(input, true, new Bounds());
                // const bounds = input.getBounds(false); //.getFastGlobalBounds();
                displacement = bounds.top;
                // console.log("disp", bounds, getGlobalBounds(uiLayer, true, new Bounds()));
            } else {
                const activeElement = document.activeElement;
                if (activeElement) {
                    const rect = activeElement.getBoundingClientRect();
                    console.log("Rect", rect, displacement);
                    // alert(`${rect.bottom} ${displacement}`);
                    if (displacement < rect.bottom)
                        return;
                    displacement *= 0.5;
                }
            }

            // If the keyboard is open, shift the entire UI layer upward
            // You can adjust this logic to only shift if the input itself is covered
            uiLayer.y = -displacement;
        } else {
            // Reset position when keyboard closes
            uiLayer.y = 0;
        }
    }
    private configureViewportChange(uiLayer: ContainerBase, input?: Input) {
        if (window.visualViewport) {
            const handleViewportChange = () => {
                const viewport = window.visualViewport!;
                // Calculate how much height was lost due to the on-screen keyboard
                const keyboardHeight = window.innerHeight - viewport.height;
                this.adjustForOnScreenKeyboard(keyboardHeight, uiLayer, input);
            };

            // Listen for both resize and scroll events on the visual viewport
            window.visualViewport.addEventListener('resize', handleViewportChange);
            window.visualViewport.addEventListener('scroll', handleViewportChange);
        }
    }

    addBackground() {
        super.addBackground();
        this.overlay.visible = false;
    }

    private onInputKeyPress(e: KeyboardEvent) {
        if (e.keyCode == 13) {
            if (this.inputElement && this.inputElement.value) {
                this.onLogin();
            }
        }
    }

    onLogin(userName = ""): void {
        userName = userName.trim();
        if (userName == "") {
            if (this.inputElement) {
                userName = this.inputElement.value || "";
            }
            if (userName == "") {
                if (this.loginButton) this.loginButton.enabled = true;
            }
        }

        if (userName.toLocaleLowerCase() == "mp3") {
            ServiceProvider.instance.audio.play("reading_words_bil", { category: "voice" });
            if (this.loginButton) this.loginButton.enabled = true;
            return;
        } else {
            ServiceProvider.instance.audio.play("star_reward_1", { category: "fx" });
        }
        if (userName == "")
            return;

        userName = userName.toLowerCase();
        if (userName == "xconsole") {
            if (this.loginButton) this.loginButton.enabled = true;
            return;
        }

        if (this.loginCallBack != null) {
            this.loginCallBack(userName, false); //saveUserName
        }
    }

    public dispose() {
        if (this.inputElement) {
            this.inputElement.destroy();
            //this.inputElement.onEnter.disconnectAll();
            // this.inputElement.dispose();
        }
        // App.instance.onSizeChange.removeByTarget(this);

        super.dispose();
    }
}
