import { Point } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { Signal } from "../../lib/Signal";
import { DialogBase } from "../../ui/DialogBase";
import { HeroCharacter } from "../characters/HeroCharacter";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ThemeManager } from "../../ThemeManager";

export class HeroCharacterButton extends ContainerBase {
    clicked = new Signal();

    private hero: HeroCharacter;
    private background: Sprite9;

    constructor() {
        super();

        const bgScale = 2;
        this.background = new Sprite9(
            ThemeManager.theme.dialogConfig.backgroundName,
            new Point(125 * bgScale, 210 * bgScale),
            ThemeManager.theme.dialogConfig.backgroundScale9Rect
        );
        this.background.scale.x = 1 / bgScale;
        this.background.scale.y = 1 / bgScale;
        this.background.x = -62;
        this.background.y = -200;
        this.addChild(this.background);

        this.hero = new HeroCharacter(0.49, 1);
        this.hero.y = -20;
        this.addChild(this.hero);

        const clickCompontent = new ClickableBehavior(this, this);
        clickCompontent.clicked.add(() => this.onClick());
    }

    private onClick() {
        this.clicked.dispatch(this);
    }

    public dispose() {
        // this.background = null;
        // this.hero = null;
        if (!this.isDisposed) {
            this.clicked.dispose();
        }
        super.dispose();
    }
}
