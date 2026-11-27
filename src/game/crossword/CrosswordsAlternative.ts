import { Point } from "pixi.js";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Tweener } from "../../lib/Tweener";
import { GraphicsBehavior } from "../verbal/GraphicsBehavior";


export class CrosswordsAlternative extends ContainerBase {
    public graphicsComponent: GraphicsBehavior;
    public draggableComponent: DraggableBehavior;

    private graphicsLayout = { text: "", fixedWidth: 65, fixedHeight: 65 };

    public constructor(public alternativeString: string, size: Point = new Point(65, 65)) {
        // console.log("Cnstr CrosswordsAlternative", alternativeString);
        super();
        this.graphicsLayout.text = alternativeString;
        this.graphicsLayout.fixedWidth = size.x;
        this.graphicsLayout.fixedHeight = size.y;

        this.label = `${alternativeString}`;
        this.graphicsComponent = GraphicsBehavior.CreateNewGraphicsBehaviour(this, this.graphicsLayout);

        //Center content
        this.graphicsComponent.sprite.pivot = new Point(
            this.graphicsComponent.sprite.width * 0.5,
            this.graphicsComponent.sprite.height * 0.5);
        this.graphicsComponent.sprite.alpha = 1;
        // Tweener.addTween(this.graphicsComponent.sprite, { time: 100, alpha: 1 });

        this.draggableComponent = new DraggableBehavior(this, this);
        this.draggableComponent.id = alternativeString;
        this.draggableComponent.updatePosition = true;

        this.draggableComponent.dragStarted.add(() => {
            // this.draggableComponent.update(0);
            // console.log("Pickup!!",  this.getGlobalPosition(undefined, false), this.scale, this.parent.scale, this.parent.parent.scale);
            // this.parent.addChild(this);
        });
        this.draggableComponent.dragEnded.add(() => {
        });
    }
}
