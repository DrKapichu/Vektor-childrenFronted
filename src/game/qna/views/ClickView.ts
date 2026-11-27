import { ClickableBehavior } from "../../../lib/graphics/behaviors/ClickableBehavior";
import { AddItemsXArgs, XItem, RevealExpectedArgs } from "../../../logiclib/controllers/qnaController";
import { BaseView } from "./BaseView";


export class ClickView extends BaseView {
    questionId: string = "0";
    _init(args: AddItemsXArgs<XItem>): void {
        const { questions, alternatives } = this.createQuestionAndAlternatives(args.items);
        this.questionId = args.items.find(o => o.type == "question")?.id || "0";
        alternatives.items.forEach(f => {
            f.framed.interactive = true;
            const cb = new ClickableBehavior(f.framed, f.framed);
            cb.clicked.add(() => this.respond([f.data.id || f.data.text || ""]));
        });
    }

    private _response: string[] = [];
    protected respond(response: string[]): void {
        this._response = [`${response[0]}:${this.questionId}`]; // click response - always just one question (id 0)

        // console.log("ClickView response", this._response);
        super.respond(this._response);
    }

    getResponse(): string[] {
        return this._response;
    }
    revealExpected(args: RevealExpectedArgs): Promise<void> {
        return Promise.resolve();
    }
}
