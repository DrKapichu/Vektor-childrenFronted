import { Texture, Point } from "pixi.js";
import { AssetLoader } from "../../lib/AssetLoader";
import { DropAreaBehavior } from "../../lib/graphics/behaviors/DropAreaBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { GraphicsBehavior } from "./GraphicsBehavior";


export class BuildWordsDropArea extends ContainerBase {
    private graphicsComponent: GraphicsBehavior;
    public dropAreaComponent: DropAreaBehavior;

    public constructor(dropRadius: number) {
        super();

        const standardTexture = AssetLoader.getAsset("inputFrame01.png")?.data as Texture; //Texture.fromFrame("inputFrame01.png");

        //Todo:Use sprite instead
        this.graphicsComponent = new GraphicsBehavior(this, standardTexture);
        this.graphicsComponent.sprite.pivot = new Point(this.graphicsComponent.sprite.width * 0.5, this.graphicsComponent.sprite.height * 0.5);
        this.graphicsComponent.sprite.height = 87;
        this.graphicsComponent.sprite.width = 70;

        this.dropAreaComponent = new DropAreaBehavior(this);
        this.dropAreaComponent.dropRadius = dropRadius;
    }
}
