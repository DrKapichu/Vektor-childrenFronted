import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { HList } from "../../../lib/graphics/ui/HList";
import { SimpleText } from "../../../lib/graphics/ui/SimpleText";
import { AddItemsXArgs, XItem, RevealExpectedArgs } from "../../../logiclib/controllers/qnaController";
import { TouchAnimation } from "../../../ui/TouchAnimation";
import { Styles } from "../../numberline/Styles";
import { TextField } from "../../widgets/ITextField";
import { KeypadWidget } from "../../widgets/KeypadWidget";
import { NumberComparisonRenderer } from "../../widgets/NumberComparisonRenderer";
import { NumberWidget } from "../../widgets/NumberWidget";
import { QNAHelpers } from "../QNAHelpers";
import { BaseView } from "./BaseView";

export class NumberComparisonView extends BaseView {
    private items: ContainerBase[] = [];
    protected _init(args: AddItemsXArgs<XItem>): void {
        const qContainer = new HList(10, "CENTER", 900);
        qContainer.position = { x: 400, y: 400};
        this.addChild(qContainer);
        
        const renderer = new NumberComparisonRenderer();
        renderer.onSubmit.add(arg => { 
            this.onRespond.dispatch([`${arg}`]);
        });

        this.items = args.items.filter(o => o.type == "question").map(o => { 
            return renderer.render(o.image || "DOT_1");
        });
        for (const o of this.items)
            qContainer.addChild(o);

        if (args.config.showHelp) {
            this.showHelp(parseInt(`${args.config.showHelp}`));
        }
    }

    getResponse(): string[] { throw new Error("Method not implemented."); }

    async revealExpected(args: RevealExpectedArgs) {
        const expected = args.analysis.expectedResponse;
        return this.showHelp(parseInt(expected));
    }

    private async showHelp(targetValue?: number) {
        const ta = this.createCorrectAnimation(targetValue);
        if (!ta) return;
        this.addChild(ta);
        await ta.startAsync();
        ta.dispose();
    }

    private createCorrectAnimation(targetValue?: number) {
        if (targetValue == null) {
            const values = this.items.map(o => parseInt(o.label));
            targetValue = Math.max.apply(null, values);
        }
        const target = this.items.find(o => o.label == `${targetValue}`);
        if (!target) {
            console.warn("No target found", targetValue);
            return;
        }
        return new TouchAnimation(true)
            .addSetPositionCommand(400, 300)
            .addMoveToTargetCommand(target, 1)
            .addTouchCommand()
            .addWaitCommand(0.7);
    }
}

export class MathTestView extends BaseView {
    private input?: NumberWidget;
    protected _init(args: AddItemsXArgs<XItem>): void {
        const text = args.items.find(o => o.type == "question")?.text || "N/A";
        const p = new SimpleText(`${text}=`, Styles.assignment.font);
        p.position = { x: 400, y: 400};

        this.addChild(p);

        const tf = new TextField();
        tf.position = { x: 480, y: 395 };
        this.addChild(tf);
        const input = new NumberWidget(tf);
        input.position = { x: 100, y: 700 };
        this.addChild(input);
        input.onSubmit.add(val => { this.onRespond.dispatch([`${val}`]); });
        this.input = input;
        if (args.config.showHelp) {
            const anim = this.input.createCorrectAnimation(`${args.config.showHelp}`);
            this.addChild(anim);
            anim.start();
        }
        // const qd = new QuestionDisplay(100, [], 0, 0, false);
        // qd.updateText();
    }
    getResponse(): string[] {
        throw new Error("Method not implemented.");
    }
    async revealExpected(args: RevealExpectedArgs) {
        if (!this.input) return;
        const expected = args.analysis.expectedResponse || "1";
        const anim = this.input.createCorrectAnimation(`${expected}`);
        return anim.startAsync();
    }
}

export class GroupitizeView extends BaseView {
    private input?: KeypadWidget;
    protected _init(args: AddItemsXArgs<XItem>): void {
        const items = args.items.filter(o => o.type == "question");
        if (items.length != 1) throw new Error(`Num items: ${items.length}`);
        const item = items[0];
        if (!item.image) throw new Error(`No image`);

        const img = QNAHelpers.createImage(item.image, 400);
        img.position = { x: 100, y: 300 };

        const tf = new TextField();
        tf.position = { x: 550, y: 450 };

        const input = new KeypadWidget(tf);
        input.position = { x: 700, y: 280 };

        this.addChild(img);
        this.addChild(tf);
        this.addChild(input);

        input.onSubmit.add(val => { this.onRespond.dispatch([`${val}`]); });
        this.input = input;

        if (args.config.showHelp) {
            const anim = this.input.createCorrectAnimation(`${args.config.showHelp}`);
            this.addChild(anim);
            anim.start();
        }
    }
    
    getResponse(): string[] {
        throw new Error("Method not implemented.");
    }
    async revealExpected(args: RevealExpectedArgs) {
        if (!this.input) return;
        const anim = this.input.createCorrectAnimation(`${args.analysis.expectedResponse}`);
        this.addChild(anim);
        return anim.startAsync();
    }
}
