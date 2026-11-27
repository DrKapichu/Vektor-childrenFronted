import { ContainerChild, Matrix, Point } from "pixi.js";
import { App } from "../App";
import { SignalX1 } from "../logiclib/signals";


export interface HtmlElementOptions {
    width?: number;
    position?: { x: number, y: number };
    track?: ContainerChild;
};

export class HtmlSceneGraphElement {
    private options: HtmlElementOptions;
    constructor(protected element: HTMLElement, options?: HtmlElementOptions) {
        this.options = options || { width: 100, position: { x: 0, y: 0 }};

        setTimeout(() => this.adjustElement(), 1); // TODO: upon next render
        //adjustInputElement();
        App.instance.onSizeChange.add(() => this.adjustElement(), this);
    }

    adjustElement() {
        //console.log("asdxx", App.instance.root.getBounds(), App.instance.stageElement.clientWidth, App.instance.stageElement.clientHeight);
        let pt = new Point(0, 0);
        if (this.options.track) {
            // options.track.updateTransform({ });
            //pt = options.track.getGlobalPosition(options.position ? new Point(options.position.x, options.position.y) : undefined);
            // console.log(this.options.track.getGlobalTransform(new Matrix(), false));
            pt = this.options.track.toGlobal(this.options.position || { x: 0, y: 0 });
            // console.log(this.options.track.getFastGlobalBounds().rectangle, pt, this.options.position);
            pt.x += App.instance.stageElement.offsetLeft;
            pt.y += App.instance.stageElement.offsetTop;
            // console.log("app", App.instance.stageElement.offsetLeft, App.instance.stageElement.offsetTop);
            // console.log("track", options.position, pt, options.track.getGlobalPosition(undefined, false), options.track.getFastGlobalBounds().left, App.instance.stageElement.offsetLeft, App.instance.stageElement.scrollLeft);
        } else if (this.options.position) {

        } else {
            // const rect = App.instance.root.getBounds();
            // pt = new Point(
            //     rect.left + rect.width / 2 - this.element.width / 2,
            //     rect.top + rect.height / 2 - this.element.height / 2
            // );
                //((document.getElementById("pixelMagicContainer").clientWidth - document.getElementsByTagName("canvas")[0].clientWidth) / 2) + "px";
        }
        this.element.style.left = `${pt.x}px`;
        this.element.style.top = `${pt.y}px`;
    }

        // App.instance.updateManager.postRendered.addOnce(() => {
        //     //TODO: need to remove this listener?
        //     inputElement.addEventListener("keypress", this.onInputKeyPress.bind(this));
        //     adjustInputElement();
        // });
}

export interface TextInputOptions extends HtmlElementOptions {
    placeholder?: string;
    preset?: string;
    useUppercase?: boolean;
    autoFocus?: boolean;
}

export class TextInput extends HtmlSceneGraphElement {
    get signals() { return this._signals.consumer; }
    private _signals = new SignalX1<string>();

    private inputElement: HTMLInputElement;
    constructor(options: TextInputOptions) {
        const inputElement = document.createElement("input");
        super(inputElement, options);
        this.inputElement = inputElement;

        inputElement.value = options.preset || "";
        inputElement.type = "text";
        inputElement.width = options.width || 100;
        inputElement.style.position = "absolute";
        // inputElement.style = "position: absolute;";
        inputElement.style.fontSize = "larger";
        inputElement.autocapitalize = options.useUppercase ? 'characters' : 'off';
        // htmlElement.autocorrect = "off";
        inputElement.autocomplete = "off";
        inputElement.placeholder = options.placeholder || "";
        inputElement.autofocus = !!options.autoFocus;

        inputElement.addEventListener("keypress", e => this._signals.dispatch(`${e.key}`));
        document.body.appendChild(inputElement);

        if (options.autoFocus !== false) inputElement.focus();
    }

    get value() { return this.inputElement.value; }
    set value(v: string) { this.inputElement.value = v; }

    get visible() { return this.inputElement.style.visibility != "hidden"; }
    set visible(v: boolean) {
        // this.inputElement.style.visibility = v ? "block" : "none";
        this.inputElement.style.visibility = v ? "visible" : "hidden";
        // console.log("visible textinput", v, this.inputElement.style.visibility);
    }

    dispose() {
        this._signals.removeAll();
        // this.element.removeEventListener("keypress", this.onInputKeyPress.bind(this));
        this.element.remove();
        App.instance.onSizeChange.removeByTarget(this);
    }
}
