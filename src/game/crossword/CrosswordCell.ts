import { Graphics, Point } from "pixi.js";
import { AssetLoader } from "../../lib/AssetLoader";
import { DropAreaBehavior } from "../../lib/graphics/behaviors/DropAreaBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { RndUtils } from "../../logiclib/utils";
import { GraphicsBehavior } from "../verbal/GraphicsBehavior";
import { CrosswordWord } from "./ProblemCrossword";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ServiceProvider } from "../../logiclib/serviceProvider";


export enum Direction {
    horizontal,
    vertical
}

export class CrosswordCell extends ContainerBase {
    public graphicsComponent: GraphicsBehavior;
    public dropAreaComponent?: DropAreaBehavior;
    public words: CrosswordWord[] = [];
    private graphicsLayout: any = {};

    private imageBackgrounds: any[] = [0xD1F2A5, 0xEFFAB4, 0xFFC48C, 0xFF9F80, 0xF1BBBB];

    constructor(public stimuliWord: string, imagePath?: string, size: Point = new Point(65, 65), directionIndicator?: Direction) {
        super();

        const isCharacter = imagePath && imagePath[0] == "#";
        const isEmpty = !imagePath;

        this.graphicsLayout.fixedWidth = size.x;
        this.graphicsLayout.fixedHeight = size.y;
        this.graphicsLayout.text = "";

        if (isCharacter) {
            this.graphicsLayout.text = imagePath.substring(1);
        }
        this.graphicsLayout.backgroundBitmap = "dialogFrame01.png";
        this.graphicsComponent = GraphicsBehavior.CreateNewGraphicsBehaviour(this, this.graphicsLayout);

        //Center content
        this.graphicsComponent.sprite.pivot = new Point(this.graphicsComponent.sprite.width * 0.5, this.graphicsComponent.sprite.height * 0.5);
        //this.components.addComponent(this.graphicsComponent);
        if (isEmpty) {
            this.graphicsComponent.sprite.alpha = 0.5;
            this.dropAreaComponent = new DropAreaBehavior(this);
            this.dropAreaComponent.id = stimuliWord;
        } else {
            if (isCharacter) {
                this.graphicsComponent.sprite.tint = RndUtils.randomItem(this.imageBackgrounds);
            } else {
                const imageSize = new Point(size.x - 5, size.y - 10);
                const cellContent = new GraphicsBehavior(this, AssetLoader.getAsset(imagePath)?.data); // Texture.fromFrame(imagePath)
                cellContent.sprite.pivot = new Point(cellContent.sprite.width * 0.5, cellContent.sprite.height * 0.5);
                cellContent.sprite.width = imageSize.x;
                cellContent.sprite.height = imageSize.y;

                const snd = (stimuliWord || "").replace("å", "aa").replace("ä", "ae").replace("ö", "oe");
                if (false && snd) {
                    const clickable = new ClickableBehavior(this, this);
                    clickable.clicked.add(() => {
                        ServiceProvider.instance.audio.play(`${snd}.mp3`);
                    });
                }
            }
        }

        if (directionIndicator != null) {
            const indicator = CrosswordCell.createDirectionIndicator(directionIndicator);
            indicator.pivot = { x: size.x / 2 - 1, y: size.y / 2 - 1 };
            this.addChild(indicator);
        }
    }

    private static createDirectionIndicator(direction: Direction) {
        const indicator = new Graphics();
        const indicatorScale = 5;
        indicator.setStrokeStyle({ width: 25, color: "#000", alpha: 1 })
        //indicator. lineStyle stroke setStrokeStyle({ width: 5, color: "#000", alpha: 1 })
            // .moveTo(0, 0)
            // .lineTo(5, 0);

            .fill({color: "#0077ff"})
            // .circle(10, 10, 20)
            .moveTo(0, 0)
            // .lineTo(20, 0)

            .lineTo(8 * indicatorScale, 0 * indicatorScale)
            .lineTo(8 * indicatorScale, 1 * indicatorScale)
            .lineTo(0 * indicatorScale, 1 * indicatorScale)

            // .lineTo(4 * indicatorScale, 2 * indicatorScale)
            // .lineTo(0, 4 * indicatorScale)
            .lineTo(0, 0)
            .fill();

        if (direction == Direction.vertical) indicator.rotation = Math.PI / 2;

        return indicator;
    }

    dispose() {
        this.graphicsComponent.dispose();
        this.dropAreaComponent?.dispose();
        this.dropAreaComponent = undefined;
        this.graphicsLayout = null;
        super.dispose();
    }
}
