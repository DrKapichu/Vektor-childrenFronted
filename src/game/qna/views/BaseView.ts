import { Graphics } from "pixi.js";
import { App } from "../../../App";
import { DraggableBehavior } from "../../../lib/graphics/behaviors/DraggableBehavior";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { HVList } from "../../../lib/graphics/ui/HVList";
import { VList } from "../../../lib/graphics/ui/VList";
import { AddItemsXArgs, XItem, RevealExpectedArgs } from "../../../logiclib/controllers/qnaController";
import { SignalX1 } from "../../../logiclib/signals";
import { ArrayUtils } from "../../../logiclib/utils";
import { TextInput } from "../../../ui/TextInput";
import { ThemeButton } from "../../../ui/ThemeButton";
import { AutoFrame } from "./../AutoFrame";
import { QNAHelpers } from "./../QNAHelpers";


export abstract class BaseView extends ContainerBase {
    protected textInput?: TextInput;

    protected respond(response: string[]) {
        this.onRespond.dispatch(response);
    }

    protected args?: AddItemsXArgs<XItem>;
    init(args: AddItemsXArgs<XItem>) {
        this.args = args;
        this._init(args);
    }
    protected abstract _init(args: AddItemsXArgs<XItem>): void;

    onRespond = new SignalX1<string[]>();

    abstract getResponse(): string[];
    abstract revealExpected(args: RevealExpectedArgs): Promise<void>;

    protected createTextInput() {
        if (this.textInput)
            return;
        this.textInput = new TextInput({ width: 100, position: { x: 400, y: 500 }, track: this });
        this.textInput.signals.add(arg => {
            if (arg == "Enter") {
                this.respond([this.textInput?.value || ""]);
            };
        });
        this.textInput.value = "";
    }

    protected addConfirmButton() {
        const confirmButton = new ThemeButton("next");
        confirmButton.position = { x: App.instance.rendererManager.stageWidth - 100, y: App.instance.rendererManager.stageHeight - 250 };
        confirmButton.clicked.add(() => this.respond(this.getResponse()));
        this.addChild(confirmButton);
    }

    protected createItem(item: XItem) {
        // console.log("createItemAAA", this?.args?.config.itemRenderer);
        const heightConfig = this?.args?.config?.imageSize;
        let fixedHeight = heightConfig && parseFloat(heightConfig);
        if (!fixedHeight) fixedHeight = 100;
        const q = QNAHelpers.createItem(item, { fixedHeight: fixedHeight, ...this?.args?.config }); // 350 100
        return q;
    }

    protected createQuestionAndAlternatives(items: XItem[]) {
        const qContainer = new VList(10, "MIN", 900);
        qContainer.position = { x: 100, y: 50 };
        this.addChild(qContainer);
        const framedQuestions = QNAHelpers.createItemsInHVList(qContainer, items.filter(o => o.type == "question"), item => this.createItem(item));

        const aContainer = new VList(10, "MIN", 300);
        aContainer.position = { x: 700, y: 50 };
        this.addChild(aContainer);
        const framedAlternatives = QNAHelpers.createItemsInHVList(aContainer, items.filter(o => o.type == "alternative"), item => this.createItem(item));

        return {
            questions: { container: qContainer, items: framedQuestions },
            alternatives: { container: aContainer, items: framedAlternatives }
        };
    }

    protected static makeDraggable(framed: AutoFrame, id?: string) {
        framed.interactive = true;
        const content = framed.content;
        if (content instanceof HVList) {
            // add "handle" that indicates draggable
            const gfx = new Graphics();

            gfx.strokeStyle = { width: 1, color: 0x000000, alpha: 0.3 };
            ArrayUtils.range(0, 5).forEach(i => {
                let y = 4 * i;
                gfx.moveTo(0, y).lineTo(10, y).stroke({ width: 1, color: 0x000000, alpha: 0.3 });
                y = 4 * i + 2;
                gfx.moveTo(0, y).lineTo(10, y).stroke({ width: 1, color: 0xffffff, alpha: 0.3 });
            });
            content.addChildAt(gfx, 0);
            framed.updateLayout();
        } else {
        }
        const bh = new DraggableBehavior(framed, framed);
        bh.id = id;
        return bh;
    }
}
