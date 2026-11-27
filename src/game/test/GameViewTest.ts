import { IProblem } from "../GameViewBase";
import { GameViewNoController } from "../GameViewNoController";
import { TestProblem } from "./TestProblem";
import { TestProblem2 } from "./TestProblem2";

export class GameViewTest extends GameViewNoController {
    protected checkIfPhaseEnd(): boolean { return false; }
    
    protected createProblem(): IProblem { 
        const problem = new TestProblem2();
        problem.position = {x: 100, y: 100};
        return problem;
     }

    protected showProblem(problem?: IProblem): void { }
}
