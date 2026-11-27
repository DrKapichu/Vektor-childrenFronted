import { DoLater } from "../../lib/DoLater";
import { NumberlineController } from "../../logiclib/controllers/numberlineController";
import { GameViewWithController } from "../GameViewWithController";
import { ProblemNumberline } from "./ProblemNumberline";

export class GameViewNumberline extends GameViewWithController {
    private problem?: ProblemNumberline;
    
    protected controllerHookup(): void {
        this.controllerHookupMain({ responseAnalyzed: true });

        this.levelIndicator.visible = true;

        const ctrl = this.controller as NumberlineController;
        ctrl.signals.showProblem.add(arg => {
            if (this.problem) this.problem.dispose();
            this.problem = new ProblemNumberline(arg.problem, ctrl, this.progVisualizer);
            this.addChild(this.problem);
        });

        ctrl.signals.responseAnalyzed.add(arg => {
            const final = () => {
                const postFinal = () => {
                    DoLater.delay(500).then(() => this.controller.start());
                }
                if (arg.finished) {
                    if (this.problem) this.problem.dispose();
                    if (!this.progVisualizer) {
                        postFinal();
                    } else {
                        this.progVisualizer?.postResponse(arg.correct, arg.finished).then(postFinal);
                    }
                } 
            }
            if (this.problem) {
                this.problem.handleResponseAnalysis(arg).then(() => final());
            } else {
                final();
            }
        });
    }

    protected async startTest() {
        super.startTest();
        await this.controller.start();
    }
}
