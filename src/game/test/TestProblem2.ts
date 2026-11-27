import { ThemeButton } from "../../ui/ThemeButton";
import { ProblemBase } from "../ProblemBase";
import { ThemeText } from "../../ui/ThemeText";
import { Point, TextStyle } from "pixi.js";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";


export class TestProblem2 extends ProblemBase {
    onInit() {
        let value = 0;
        const frame = new Sprite9("inputFrame01.png", new Point(90, 100));
        this.addChild(frame);
        const counter = new ThemeText("0", new TextStyle({ fontFamily: "Oswald Regular", fontSize: "48px", align: "center"}));
        this.addChild(counter);

        const attackButton = new ThemeButton("Attack!");
        attackButton.position = { x: 100, y: 100 };
        this.addChild(attackButton);
        attackButton.clicked.add(() => {
            value += 10;
            counter.text = `${value}`;
            if (value >= 30) {
                this._completedProblem.dispatch(true);
            }
        });

        const attackedButton = new ThemeButton("Be attacked");
        attackedButton.position = { x: 200, y: 100 };
        this.addChild(attackedButton);
        attackedButton.clicked.add(() => {
            this._completedProblem.dispatch(false);
        });
    }
}
