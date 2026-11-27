import { SimpleText } from "../../../lib/graphics/ui/SimpleText";
import { VList } from "../../../lib/graphics/ui/VList";
import { AddItemsXArgs, XItem, RevealExpectedArgs } from "../../../logiclib/controllers/qnaController";
import { BaseView } from "./BaseView";
import { QNAHelpers } from "./../QNAHelpers";


export class SortView extends BaseView {
    _init(args: AddItemsXArgs<XItem>): void {
        const aContainer = new VList(10, "MIN", 300);
        aContainer.position = { x: 400, y: 80 };
        this.addChild(aContainer);
        const framedAlternatives = QNAHelpers.createItemsInHVList(aContainer, args.items.filter(o => o.type == "alternative"), this.createItem);

        framedAlternatives.forEach(o => BaseView.makeDraggable(o.framed, o.data.id));

        const qItem = args.items.find(o => o.type == "question");
        if (qItem) {
            const q = new SimpleText(qItem.text || "");
            q.position = { x: 400, y: 50 };
            this.addChild(q);
        }
    }
    getResponse(): string[] {
        throw new Error("Method not implemented.");
    }
    revealExpected(args: RevealExpectedArgs): Promise<void> {
        throw new Error("Method not implemented.");
    }
}
