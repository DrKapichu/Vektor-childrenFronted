import { Rectangle, Point } from "pixi.js";
import { ContainerBase } from "../ContainerBase";
import { Sprite9 } from "./Sprite9";


export class InsetFrame extends ContainerBase {
    public static defaultBackgroundName = "magic_inset_frame.psd";
    public static selectedBackgroundName = "magic_golden_inset_frame.psd";
    public static defaultBackgroundScale9Rect = new Rectangle(30, 30, 130, 130);
    public static defaultBackgroundScale = 2;

    private background: Sprite9;

    constructor(frameWidth = 300, frameHeight = 300, isSelected = false) {
        super();

        const bgScale = InsetFrame.defaultBackgroundScale;
        this.background = new Sprite9(
            isSelected ? InsetFrame.selectedBackgroundName : InsetFrame.defaultBackgroundName,
            new Point(frameWidth * bgScale, frameHeight * bgScale),
            InsetFrame.defaultBackgroundScale9Rect
        );
        this.background.scale.x = 1 / bgScale;
        this.background.scale.y = 1 / bgScale;

        this.addChild(this.background);
    }

    public dispose() {
        super.dispose();
        // this.background=null;
    }
}
