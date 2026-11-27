import { Point, PointData, Rectangle, TextStyle } from "pixi.js";
import { Item, Phase } from "../../logiclib/controllers/gameController";
import { ThemeText } from "../../ui/ThemeText";
import { WMProblem } from "./WMProblem";
import { WMButton } from "./WMButton";
import { Tweener } from "../../lib/Tweener";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Settings } from "../../Settings";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { AddItemArgs, GameSignalsPublicWM } from "../../logiclib/controllers/wmController";

export class WMNumbersProblem extends WMProblem {
    private stimuliContainer = new StimuliSequence();
    private inputContainer = new ContainerBase();

    postConstruct() {
        this.addChild(this.inputContainer);
        this.addChild(this.stimuliContainer);
        this.inputContainer.visible = false;

        (this.controller.signals as GameSignalsPublicWM).phaseChange.add(arg => {
            if (arg.phase < Phase.response) {
                this.userPrompted = false;
            }

            if (arg.phase == Phase.preStimulus) {
                this.inputContainer.visible = false;
                this.stimuliContainer.reset();
                this.stimuliContainer.visible = true;

            } else if (arg.phase == Phase.stimulus) {
                const stim = this.controller.currentStimulus;
                if (!stim) throw new Error("No stim");
                this.stimuliContainer.prepareItems(stim.sequence as number[]);
            }
        });
    }

    public static idToText(id: string | number) { return `${(typeof id == "string" ? parseInt(id) : id) + 1}`; }

    protected createItem(item: Item): WMButton {
        const sp = new WMNumberButton(item.id, `${WMNumbersProblem.idToText(item.id)}`);
        sp.position = this.getItemPosition(item, 0, 125);
        return sp;
    }

    private userPrompted: boolean = false;
    async prePromptUser() {
        await this.stimuliContainer.rotate();
        this.stimuliContainer.visible = false;
        this.inputContainer.visible = true;
        await super.promptUser();
    }
    async promptUser() {
        this.userPrompted = true;
    }

    // async createItemsPublic(arg: AddItemArgs) {
    //     this.createItems(arg);
    // }
    protected createItems(arg: AddItemArgs): void {
        super.createItems(arg, this.inputContainer);
    }

    protected hilite(id: string, on: boolean) {
        if (this.userPrompted) {
            super.hilite(id, on);
        } else {
            if (on) {
                this.hilitedIdSequence.splice(0, 0, id);
                this.stimuliContainer.showNext();
            }
        }
    }
}

export class StimuliSequence extends ContainerBase {
    private hiliteItems: StimuliItem[] = [];
    constructor() {
        super();
    }

    reset() {
        this.hiliteItems.forEach(o => o.dispose());
        this.hiliteItems = [];
    }

    rotate() {
        return new Promise<void>((res, rej) => {
            Tweener.addTween(this, { rotation: Math.PI, time: 1, onComplete: () => res() })
        });
    }

    prepareItems(items: number[]) {
        this.currentIndex = 0;
        this.rotation = 0;
        this.hiliteItems = items.map((o, i) => { 
            const sp = new StimuliItem(WMNumbersProblem.idToText(o));
            sp.x = i * 50;
            sp.visible = false;
            this.addChild(sp);
            return sp;
        });
    }

    private currentIndex = 0;
    showNext() {
        const sp = this.hiliteItems[this.currentIndex];
        sp.visible = true;
        this.displayOneItem(sp, this.currentIndex, this.hiliteItems.length);
        this.currentIndex++;
    }

    displayOneItem(sp: StimuliItem, index: number, seqLen: number) {
        const smallSize = 30;
        const xPos = -((seqLen - 1) * 0.5 - index) * (smallSize + 20);

        const common = { delay: 0.9, time: 0.4 };
        Tweener.addTween(sp, { ...common, x: xPos, y: 0, height: smallSize, width: smallSize});
        Tweener.addTween(sp.textfield, { ...common, alpha: 0.0001 });
        //TODO: // if (this.showDemoAnimation) { // add extra time so sequence animation is finished before help animation
        //     this.timeAfter += 0.3;
        // }
    }
}

export class StimuliItem extends ContainerBase {
    public textfield: SimpleText;
    private background: Sprite9;

    constructor (text: string, font: TextStyle = new TextStyle({fontFamily: "Oswald Regular", fontSize: "80px", fill:"black"}), minWidth = 150, minHeight = 150) {
        super();

        this.textfield = new SimpleText(text, font, false);
        this.textfield.position.x = -this.textfield.width * 0.5;
        this.textfield.position.y = -this.textfield.height * 0.5;
        this.addChild(this.textfield);

        const contentWidth = Math.max(minWidth, this.textfield.width + Settings.defaultBuffer * 4);
        this.background = new Sprite9("buttonFrame03.png", new Point(contentWidth, minHeight), new Rectangle(14, 14, 1, 1));
        this.background.position.x=-contentWidth*0.5;
        this.background.position.y=-minHeight*0.5;
        this.addChildAt(this.background, 0);
    }
}

export class WMNumberButton extends WMButton {
    constructor(id: string, text: string, txNameTemplate?: string, size?: PointData) {
        const tx = WMNumberButton.createTextures(text, size);
        super(id, tx[0], tx[1], tx[2]);
    }

    static defaultTextStyle = new TextStyle({ fontFamily: "Oswald Light", fontSize: "46px", fill: "white" });

    private static createTextures(text: string, size?: PointData) {
        if (!size) size = { x: 90, y: 100 };
        const textStyle = WMNumberButton.defaultTextStyle;
        const renderComp = new ThemeText(undefined, textStyle);
        renderComp.backgroundBitmap = "buttonFrame01.png";
        renderComp.backgroundRect = new Rectangle(14, 14, 1, 1);
        renderComp.fixedWidth = size.x;
        renderComp.fixedHeight = size.y;
        renderComp.outsideBuffer = 24;
        renderComp.invisibleBuffer = 0;
        renderComp.backgroundColor = 0x0384b2;
        renderComp.textColor = 0xFFFFFF;
        renderComp.roundness = 0; //10;
        renderComp.backgroundAlpha = 1;
        renderComp.fontOffsetY = 3;
        // renderComp.style =  //Styles.font_ui_wm_numberButtons;
        renderComp.text = text;
        const defaultBmp = renderComp.getRendered();

        // hilite
        renderComp.backgroundBitmap = "buttonFrame02.png";
        renderComp.backgroundColor = 0x029dd5;
        const hiliteBmp = renderComp.getRendered();

        // down
        renderComp.backgroundColor = 0x029dd5;
        renderComp.textColor = 0x000000;
        renderComp.backgroundBitmap = "buttonFrame03.png";
        const stimuliBmp = renderComp.getRendered();

        return [defaultBmp, hiliteBmp, stimuliBmp];
    }
}

