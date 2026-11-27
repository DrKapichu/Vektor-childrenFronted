import { Point } from "pixi.js";
import { DoLater } from "../../lib/DoLater";
import { App } from "../../App";
import { DraggableNPalsBar } from "./DraggableNPalsBar";
import { TouchAnimation } from "../../ui/TouchAnimation";

export class NPalsInstruction {
    private touchAnimation?: TouchAnimation;

    // playInstructions() {
    //     const instructionLength = 2 * 1000;
    //     new DoLater(this, this.createHintAnimation, instructionLength);
    // }
    
    createHintAnimation(targetPosition: Point, correctAlternative: DraggableNPalsBar) {
        // TODO:
        // parent.removeChild(this);
        // parent.addChild(this);

        this.touchAnimation = new TouchAnimation();
        this.touchAnimation.position = new Point(App.instance.rendererManager.stageWidth * 0.5, App.instance.rendererManager.stageHeight * 0.5);

        this.touchAnimation.addMoveToTargetCommand(correctAlternative, 1)
            .addStartDrag(correctAlternative)
            .addMoveCommand(2, targetPosition.x, targetPosition.y)
            .addStopDrag()
            .start();

        return this.touchAnimation;
    }

    stopHintAnimation() {
        // this.showInstructions = false;
        DoLater.clearCallsToFunction(this, this.createHintAnimation);
        if (this.touchAnimation) {
            this.touchAnimation.dispose();
            this.touchAnimation = undefined;
        }
    }
}
