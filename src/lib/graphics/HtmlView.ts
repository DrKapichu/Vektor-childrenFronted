import { Rectangle } from "pixi.js";
import { HtmlElementOptions, HtmlSceneGraphElement } from "../../ui/TextInput";

export interface HtmlViewOptions extends HtmlElementOptions {
    rounding?: number;
    margin?: number;
    rect?: Rectangle;
}

export class HtmlView extends HtmlSceneGraphElement {
    private wrapper: HTMLDivElement;
    private content: HTMLDivElement;

    constructor(options?: HtmlViewOptions) {
        const {wrapper, content} = HtmlView.create(options);
        if (!options) options = {};
        if (!options.position && options.rect) options.position = { x: options.rect.left, y: options.rect.top };
        super(wrapper, options);
        this.wrapper = wrapper;
        this.content = content;
    }

    setHTMLUnsafe(html: string) {
        this.content.setHTMLUnsafe(html);
    }
    get contentHtml() { return this.content.innerHTML; }

    static create(options?: HtmlViewOptions) {
        if (!options) options = <HtmlViewOptions>{};
        if (options.rect == null) options.rect = new Rectangle();
        if (options.rounding == null) options.rounding = 16;
        if (options.margin == null) options.margin = 5;
        const contentElement = document.createElement("div");
        contentElement.style = `background-color: white; position: absolute; left: ${options.rounding / 2 + options.margin}px; top: ${options.rounding / 2 + options.margin}px;  `;
        contentElement.tabIndex = 0;
        contentElement.id = "jspsych-content";

        const contentWrapperElement = document.createElement("div");
        contentWrapperElement.className = "jspsych-content-wrapper";
        //const styleRect = `top: ${options.rect.top}px; left: ${options.rect.left}px; width:${options.rect.width}px; height:${options.rect.height}px;`;
        const styleSize = `width:${options.rect.width}px; height:${options.rect.height}px;`;
        // console.log("styleRect", styleRect);
        contentWrapperElement.style = `position: absolute; ${styleSize} z-index: 99;` // background-color: white;

        //const frame = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        const parser = new DOMParser();
        const filter = `
<filter id="black-glow">
    <feColorMatrix type="matrix" values=
                "0 0 0 0   0
                    0 0 0 0   0
                    0 0 0 0   0
                    0 0 0 0.7 0"/>
    <feGaussianBlur stdDeviation="${options.margin}" result="coloredBlur"/>
    <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
    </feMerge>
</filter>
        `;
        const svgString = `
<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
    ${""}
    </defs>
    <rect rx="${options.rounding}px" width="${options.rect.width - options.margin * 2}" height="${options.rect.height - options.margin * 2}" x="${options.margin}" y="${options.margin}" 
        style="fill:white;stroke-width:8;stroke:#8885" filter="url(#black-glow)" />
</svg>
        `;
        const frame = parser.parseFromString(svgString, "image/svg+xml").documentElement;
        contentWrapperElement.appendChild(frame);

        contentWrapperElement.appendChild(contentElement);

        document.body.appendChild(contentWrapperElement);

        return { wrapper: contentWrapperElement, content: contentElement };
    }
}