import { Rectangle, TextStyle } from "pixi.js";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { ThemeText } from "./ThemeText";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";

export class ThemeButton extends BitmapButton {
    constructor(textOrTextId: string, disableAfterClick = false, size: "small" | "medium" = "medium") {
        const { icon, text} = ThemeButton.getIconAndText(textOrTextId);

        // standard state
        const themedText = ThemeButton.createThemedText("magicalButtonBg1.psd", text, icon, size);
        const standardTexture = themedText.getRendered();

        // over state
        themedText.backgroundBitmap = "magicalButtonBg2.psd";
        const overTexture = themedText.getRendered();

        super(standardTexture, overTexture, undefined, undefined, disableAfterClick);

        this.scale = 0.5;
    }

    static createThemedText(bg: string, text: string, icon?: string, size?: "small" | "medium") {
        const textStyle = new TextStyle({ fontFamily: "Oswald Light", fontSize: "36px", fill: "white",
            dropShadow: { angle: Math.PI / 4, distance: 4, color: "rgba(0,0,0,0.5)" }
        });
        const themedText = new ThemeText(undefined, textStyle);
        if (icon) {
            themedText.icon = new SimpleBitmap(icon);
            //themedText.iconPosition = iconPosition;
        }
        themedText.backgroundBitmap = bg;
        const scale = 2; //ThemedText.defaultButtonScale

        themedText.text = text;

        const fixedHeightFactor = size == "medium" ? 70 : (size == "small" ? 50 : null);
        if (fixedHeightFactor) themedText.fixedHeight = fixedHeightFactor * scale;

        themedText.backgroundRect = new Rectangle(45, 52, 48, 2); //Rectangle(14,14,1,1); //.defaultBackgroundScale9Rect;
        themedText.outsideBuffer = 24 * scale;
        themedText.invisibleBuffer = 0 * scale;
        themedText.textColor = 0xFFFFFF;
        // themedText.style = 
        themedText.fontOffsetY = -2 * scale;
        themedText.updateContent();

        return themedText;
    }

    private static getIconAndText(textOrTextId: string) {
        let icon = "";
        const iconName = "magic_icon_##.psd"; //ThemeButton.defaultIconName
        switch(textOrTextId.toLowerCase()) // set possible icon
        {
            case "login":
            case "next":
            case "start":
            case "competeAgain":
                icon = iconName.replace("##", "right");
                textOrTextId = "";
                break;
            case "logout":
            case "previous":
                icon = iconName.replace("##", "left");
                textOrTextId = "";
                break;
            case "map":
                icon = iconName.replace("##", "map");
                textOrTextId = "";
                break;
            case "ok":
            case "done":
            case "close":
                icon = iconName.replace("##", "close");
                textOrTextId = "";
                break;
            default:
                break;
        }
        return { icon: icon, text: ThemeText.getString(textOrTextId) };
    }
}
