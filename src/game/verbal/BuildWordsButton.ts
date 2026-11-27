import { ObservablePoint, Point } from "pixi.js";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { GraphicsBehavior } from "./GraphicsBehavior";


export class BuildWordsButton extends ContainerBase {
    public graphicsComponent: GraphicsBehavior;
    public draggableComponent?: DraggableBehavior;
    public clickableComponent?: ClickableBehavior;

    private graphicsLayout = { text: "", fixedWidth: 70, fixedHeight: 90 };

    public constructor(public alternativeString: string, buttonMode: "click" | "drag", position?: ObservablePoint) {
        super();
        this.graphicsLayout.text = alternativeString;
        this.graphicsComponent = GraphicsBehavior.CreateNewGraphicsBehaviour(this, this.graphicsLayout);

        this.graphicsComponent.sprite.pivot = new Point(this.graphicsComponent.sprite.width * 0.5, this.graphicsComponent.sprite.height * 0.5);
        if (buttonMode == "click") {
            this.clickableComponent = new ClickableBehavior(this, this);
            this.clickableComponent.clicked.add(() => { });
        } else {
            this.draggableComponent = new DraggableBehavior(this, this);
            this.draggableComponent.updatePosition = true;
            if (position != null) {
                this.draggableComponent.originPosition = position.clone();
                this.position = position;
            }
            this.draggableComponent.dragStarted.add(() => {
                if (this.parent) this.parent.addChild(this);
            });
        }
    }

    public dispose() {
        super.dispose();
        this.graphicsComponent.dispose();
        this.draggableComponent?.dispose(); // = undefined;
        this.clickableComponent?.dispose(); // = undefined;
    }
}
