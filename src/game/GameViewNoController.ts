import { UpdateProgressArgs } from "../logiclib/controllers/gameController";
import { GameViewBase, IProblem } from "./GameViewBase";

export abstract class GameViewNoController extends GameViewBase {
    protected problem?: IProblem;
    protected progress: UpdateProgressArgs = { criteria: <any>{ target: { value: 0, percentage: 0 }, fail: { value: 0, percentage: 0 }, end: { value: 0, percentage: 0 } }};

    protected async startTest() {
        await super.startTest();
        await this.startNextProblem();
    }

    protected async startNextProblem() {
        if (this.problem) {
            this.problem.dispose();
        }
        if (this.isDisposed || this.checkIfPhaseEnd()) {
            this.problem = undefined;
        } else {
            this.problem = this.createProblem();
        }

        if (this.problem) {
            this.problem.completedProblem.add((wasCorrect) => {
                // console.log("xcomple", wasCorrect);
                if (wasCorrect) {
                    this.progress.criteria.target.value += 0.2;
                } else {
                    this.progress.criteria.fail.value += 0.2;
                }
                if (this.progVisualizer) {
                    this.progVisualizer.progress = this.progress;
                    this.progVisualizer?.postResponse(wasCorrect, true).then(() => {
                        this.startNextProblem();
                    });
                } else {
                    this.startNextProblem();
                }
            });

            this.addChild(this.problem);
            this.problem.onInit();

            this.showProblem(this.problem);
        }
        else {
        }
    }

    protected abstract checkIfPhaseEnd(): boolean;
    protected abstract createProblem(): IProblem;
    protected abstract showProblem(problem: IProblem): void;
}
