import { TextStyle } from "pixi.js";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { HList } from "../lib/graphics/ui/HList";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { ContainerBase } from "../lib/graphics/ContainerBase";

export class LevelIndicator extends ContainerBase {
    public static defaultLevelFont: TextStyle = new TextStyle({
        fontFamily: "Oswald Light", //['Helvetica', 'Arial', 'sans-serif'],
        fontSize: 36,
        fill: 0xFFFFFF
      });
    public static defaultLevelIcon = "magic_icon_level.psd";

    private level: number = -1;
    private levelText: SimpleText;
    private horisontalGap = 10;
    private sideBuffer = 10;
    private icon: SimpleBitmap;

    constructor() {
        super();

        const container = new HList(this.horisontalGap);
        container.position.x = this.sideBuffer;
        this.addChild(container);

        this.icon = new SimpleBitmap(LevelIndicator.defaultLevelIcon);
        this.icon.scale = 0.5;
        container.addChild(this.icon);
        this.icon.visible = false;

        this.levelText = new SimpleText("", LevelIndicator.defaultLevelFont);
        this.levelText.y = this.icon.height * 0.5 - this.levelText.height * 0.56;
        container.addChild(this.levelText);
    }

    public setLevel(level: number, revealAnim: boolean = true) {
        if (level != this.level) {
            this.icon.visible = true;
            this.levelText.text = this.getLevelString(level);
            if (revealAnim) {
                // new RevealEffect(this, 0, "POP")
            }
            this.level = level;
        }
    }

    private getLevelString(level: number) {
        const lang = "sv"; // SR.instance.preferredLanguage
        const decimator = 1.1.toLocaleString(lang).substring(1, 2);
        return (Math.round(level * 10) / 10).toString().replace(".", decimator);
    }
}