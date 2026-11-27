import { Graphics } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { MathUtils } from "../../logiclib/utils";
import { Styles } from "./Styles";
import { NumberlineFormattingHelpers } from "./NumberlineFormattingHelpers";

export class Numberline extends ContainerBase {
    private markerMods = [
        { y: -79, height: 91, width: 2, mod: 1000 },
        { y: -14, height: 26, width: 4, mod: 10 },
        { y: -10, height: 22, width: 2, mod: 5 },
        { y: 2, height: 10, width: 2, mod: 1 },
        { y: 6, height: 8, width: 1, mod: 0.5 },
        { y: 6, height: 4, width: 1, mod: 0.1 }
    ];

    constructor(private totalWidth: number, private totalHeight: number, private lineWidth: number, private min: number, private max: number, private labelMod: number,
        private decimals: number, private fractions: number)
    {
        super();
        // console.log("NumberLine constr", this.min, this.max, this.labelMod, this.decimals, this.fractions);
        if (this.fractions != 0) {
            this.markerMods = [
                {y: -79, height: 91, width: 2, mod: 1000},
                {y: -10, height: 22, width: 2, mod: 5},
                {y:   2, height: 10, width: 2, mod: 1},
                {y:   6, height:  4, width: 2, mod: 1 / this.fractions},
            ]
        } else if (this.decimals == 0) {
            this.markerMods = [
                {y: -79, height: 91, width: 2, mod: 1000},
                {y: -14, height: 26, width: 4, mod: 10},
                {y: -10, height: 22, width: 2, mod: 5},
                {y:   2, height: 10, width: 2, mod: 1},
            ];
        } else if (this.decimals == 2) {
            this.markerMods = [
                {y: -79, height: 91, width: 2, mod: 1000},
                {y: -14, height: 26, width: 4, mod: 10},
                {y: -10, height: 22, width: 2, mod: 5},
                {y: 2, height: 10, width: 2, mod: 1},
                {y: 6, height: 8, width: 1, mod: 0.5},
                {y: 6, height: 4, width: 1, mod: 0.1},
                {y: 6, height: 2, width: 1, mod: 0.01}
            ];
        }
        // console.log("DECIMALS", this.decimals);
        this.updateLine();
    }

    private updateLine() {
        const minStep = Math.min.apply(null, this.markerMods.map(o=>o.mod));
        const graphics = new Graphics();
        graphics.fill({ color: Styles.numberline.color });
        graphics.rect(0, 0, this.totalWidth, this.lineWidth);

        const totalRange = this.max - this.min;
        for (let i = 0; i <= totalRange + 0.0005; i += minStep) {
            const xPos = (i / totalRange) * this.totalWidth;
            if (i == 0 || MathUtils.approximately(i, totalRange)) {
                graphics.rect(xPos - 2, -10, 4, 22);
            } else {
                for (let u = 0; u < this.markerMods.length; u++) {
                    const currentMarker = this.markerMods[u];
                    if (MathUtils.approximatelyDividable(this.min + i, currentMarker.mod)) {
                        graphics.rect(xPos - currentMarker.width * 0.5, currentMarker.y, currentMarker.width, currentMarker.height);
                        break;
                    }
                }
            }
        }
        graphics.fill();

        if (this.labelMod > 0) {
            const space = 1.0 * totalRange / this.totalWidth;
            const arr: { xPos: number, i: number, text: string }[] = [];
            for (let i = Math.abs(this.min % this.labelMod); i < totalRange + this.labelMod * 0.1; i += this.labelMod) {
                arr.push({
                    xPos: (i / totalRange) * this.totalWidth,
                    i: i,
                    text: NumberlineFormattingHelpers.getNumberString(this.min + i, this.decimals, this.fractions)
                });
            }

            const maxWidth = Math.max.apply(null, arr.map(o => o.text.length));
            const style = Styles.numberline.font.clone();
            style.fontSize = maxWidth / arr.length < 0.4 ? "24px" : "32px";
            // console.log("mw", maxWidth, arr.length, maxWidth / arr.length);

            arr.forEach(o => {
                const i = o.i;
                const xPos = o.xPos;
            // })
            // for (let i = Math.abs(this.min % this.labelMod); i < totalRange + this.labelMod * 0.1; i += this.labelMod) {
                // const xPos = (i / totalRange) * this.totalWidth;
                // const text = NumberlineFormattingHelpers.getNumberString(this.min + i, this.decimals, this.fractions);
                const label = new SimpleText(o.text, style);
                //label.alpha = 0.5;

                const minusSignWidth = -2.5;
                label.position.x = xPos - label.width * 0.5 + this.lineWidth * 0.5 + (this.min + i < 0 ? minusSignWidth : 0) - 2;
                label.position.y = this.totalHeight + 11 - 6;
                label.interactive = false;
                label.interactiveChildren = false;
                this.addChild(label);
            });
        }
        this.addChild(graphics);
    }
}
