import { Point } from "pixi.js";
import { ThemeButton } from "../../ui/ThemeButton";
import { ProblemBase } from "../ProblemBase";


export class TestProblem extends ProblemBase {
    onInit() {
        const attackButton = new ThemeButton("Attack!", true);
        attackButton.clicked.add(() => {
            this._completedProblem.dispatch(true);
        });
        this.addChild(attackButton);

        const beAttackedButton = new ThemeButton("Be attacked!", true);
        beAttackedButton.clicked.add(() => {
            this._completedProblem.dispatch(false);
        });
        this.addChild(beAttackedButton);
        beAttackedButton.position = new Point(0, 80);
    }
}
