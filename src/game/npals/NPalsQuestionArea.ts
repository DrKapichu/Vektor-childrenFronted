import { Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Tweener } from "../../lib/Tweener";
import { FallingNPalsBar } from "./FallingNPalsBar";
import { NPalsBarCreatorNew } from "./NPalsBarCreator";
import { NPalsStimuliItem } from "../../logiclib/controllers/npalsController";
import { Trigonometry } from "../../utilsPixi";

export class NPalsQuestionArea extends ContainerBase {
    private fallingBar?: FallingNPalsBar;
    private fallTweener?: Tweener;

    private previousQuestions: ContainerBase[] = [];

    constructor(private rect: Rectangle, private maxNumItems: number = 10) {
        super();
    }

    private getTargetPosition(index: number) {
        const pt = new Point(
            this.rect.x + this.rect.width * 0.5,
            this.rect.y + this.rect.height - (this.rect.height / this.maxNumItems * (index + 0)));
        return pt;
    }

    get targetPosition() {
        return this.getTargetPosition(this.previousQuestions.length - 1); // item.index
    }

    get currentQuestionItem() { return this.currentItem; }

    private currentItem?: NPalsStimuliItem;

    createQuestion(item: NPalsStimuliItem) {
        this.currentItem = item;
        const txs = new NPalsBarCreatorNew().createSnapshotsFromItem(item, true);
        const fallingBar = new FallingNPalsBar(txs.standard, txs.selected);
        const targetPosition = this.getTargetPosition(this.previousQuestions.length);

        fallingBar.position = { x: targetPosition.x, y: 0 };
        const moveDist = Trigonometry.calcDistance(fallingBar.position.x - targetPosition.x, fallingBar.position.y - targetPosition.y);
        this.fallTweener = Tweener.addTween(fallingBar, { y: targetPosition.y, time: moveDist / 800, transition: "linear" });
        this.fallingBar = fallingBar;
        this.addChild(fallingBar);
        this.previousQuestions.push(fallingBar);
        return fallingBar;
    }

    fillQuestion() {
        this.fallingBar && this.fallingBar.fillBar();
    }
    dispose() {
        this.fallTweener && this.fallTweener.dispose();
        super.dispose();
    }
}