import { TextStyleOptions, Rectangle, Sprite, Texture } from "pixi.js";
import { BehaviorBase } from "../../lib/graphics/behaviors/BehaviorBase";
import { BehaviorManager } from "../../lib/graphics/behaviors/BehaviorManager";
import { IBehaviorManager } from "../../lib/graphics/behaviors/IBehaviorManager";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ThemeText } from "../../ui/ThemeText";


export class SelectableGraphicsBehavior extends BehaviorBase {

    public static font_problemNumberButtons: TextStyleOptions = { fontFamily: "OswaldBold", fill: "black", fontSize: "46px" };

    public static CreateNewGraphicsBehavior(parent: ContainerBase, param: any = null): SelectableGraphicsBehavior {
        const textRenderer = new ThemeText(undefined, SelectableGraphicsBehavior.font_problemNumberButtons);

        //normal state
        textRenderer.backgroundBitmap = "buttonFrame03.png";
        textRenderer.backgroundRect = new Rectangle(14, 14, 1, 1);
        textRenderer.outsideBuffer = 24;
        textRenderer.invisibleBuffer = 0;
        textRenderer.textColor = 0x000000;
        textRenderer.fontOffsetY = -2; //-2;
        textRenderer.fixedHeight = 70;
        textRenderer.fixedWidth = 70;

        if (param != null && typeof param != "undefined") {
            for (const property in param) {
                (<any>textRenderer)[property] = param[property];
            }
        }

        const standardTexture = textRenderer.getRendered();

        // over state
        //Todo: use a matching over texture.
        //textRenderer.backgroundBitmap="buttonFrame03.png";
        const overTexture = textRenderer.getRendered();
        return new SelectableGraphicsBehavior(parent, standardTexture, overTexture);
    }

    public sprite: Sprite;

    constructor(parent: ContainerBase, private onUnselectedTexture: Texture, private onSelectedTexture: Texture) {
        super(parent, true);
        this.sprite = new Sprite(onUnselectedTexture);
        this.initialize();
    }

    onAdded(manager: IBehaviorManager): void {
        super.onAdded(manager);
        (<BehaviorManager>manager).parent.addChild(this.sprite);
    }

    onRemoved(manager: IBehaviorManager): void {
        super.onRemoved(manager);
        (<BehaviorManager>manager).parent.removeChild(this.sprite);
    }

    public select() { this.setSelected(true); }
    public deselect() { this.setSelected(false); }

    public setSelected(isSelected: boolean) {
        this.sprite.texture = isSelected ? this.onSelectedTexture : this.onUnselectedTexture;
    }

    public dispose() {
        this.parent.removeChild(this.sprite);
        super.dispose();
        // this.onSelectedTexture = null;
        // this.onUnselectedTexture = null;
    }
}
