import { GameViewWithController } from "../GameViewWithController";
import { GameSignalsPublicQnA, QnAController } from "../../logiclib/controllers/qnaController";
import { GroupitizeView, MathTestView, NumberComparisonView } from "./views/NumberComparisonView";
import { BaseView } from "./views/BaseView";
import { DragDropView } from "./views/DragDropView";
import { SortView } from "./views/SortView";
import { ClickView } from "./views/ClickView";

export class GameViewQnA extends GameViewWithController {
    private view?: BaseView;

    protected controllerHookup() {
        this.controllerHookupMain();
        // console.log("GameViewQnA");
        const signals = this.controller.signals as GameSignalsPublicQnA;
        
        signals.revealExpected.add(args => {
            if (this.view) {
                return this.view.revealExpected(args);
            }
        });

        signals.addItemsX.add(args => {
            this.disposeAllChildren();

            if (args.mode === "Text" || true) {
            }

            if (args.config?.view) {
                switch (args.config?.view) {
                    case "NumberComparison":
                        this.view = new NumberComparisonView();
                        break;
                    case "MathTest":
                        this.view = new MathTestView();
                        break;
                    case "Groupitize":
                        this.view = new GroupitizeView();
                }
            }
            if (!this.view) {
                switch (args.mode) {
                    case "Connect":
                        this.view = new DragDropView();
                        break;
                    case "Sort":
                        this.view = new SortView();
                        break;
                    default:
                        this.view = new ClickView();
                }
            }

            if (this.view) {
                this.view.init(args);
                this.addChild(this.view);
                this.view.onRespond.add(arg => {
                    // console.log("qna responded", arg);
                    (this.controller as QnAController).respond(arg);
                });
            }
        });

        signals.responseAnalyzed.add(arg => {
            if (arg.finished) {
                if (!arg.correct) {
                    // TODO: hilite correct one
                }
                // console.log("Qna an", arg);
                // if (!this.isPhaseEnded)
                if (arg.meta?.phaseInfo.finished == true)
                    return;
                this.controller.start();
            }
        });
    }

    protected async startTest() {
        // console.log("QnA startTest");
        await super.startTest();
        await this.controller.start();
    }

    protected async endPhase() {
        if (this.view) this.view.dispose();
        await super.endPhase();
    }
}
