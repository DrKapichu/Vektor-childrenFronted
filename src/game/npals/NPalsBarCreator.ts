import { Container, Graphics, Point, Rectangle, TextStyle, Texture } from "pixi.js";
import { ArrayUtils } from "../../logiclib/utils";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { BarType, NPalsItemBase } from "../../logiclib/controllers/npalsController";
import { SceneGraph } from "../../lib/graphics/SceneGraph";

export type CreateNPalsBarOptions = {
    activeButtons: number,
    isSelected?: boolean,
    reverseOrder?: boolean,
    maxButtons?: number,
    barType?: BarType,
    fillInactive?: boolean,
    revealednumber?: number,
    extraSpaceEvery?: number,
    splitBarsAtExtraSpace?: boolean
};

// export interface NPalsBarCreator {
//     create(options: CreateNPalsBarOptions): Container; //Texture
// }

export class NPalsBarCreatorNew { //implements NPalsBarCreator {
    private static _prerenderedItems: Container[] = [];
    private static _prerenderedSize: Point = new Point(0, 0);
    private static prerender(size: Point, numColors: number = 10) {
        if (NPalsBarCreatorNew._prerenderedSize.x != size.x
            || NPalsBarCreatorNew._prerenderedSize.y != size.y
            || numColors > NPalsBarCreatorNew._prerenderedItems.length)
        {
            NPalsBarCreatorNew._prerenderedItems.forEach(_ => { if ((<any>_).dispose) { (<any>_).dispose(); } });
            NPalsBarCreatorNew._prerenderedSize = size;
            NPalsBarCreatorNew._prerenderedItems =
                ArrayUtils.range(1, numColors).map(_ => NPalsBarCreatorNew.createSprite(_, size));
        }
        return NPalsBarCreatorNew._prerenderedItems;
    }

    private static createSprite(color: number, size: Point): Container {
        const subMargins = new Point(12, 12);
        const txName =  `tenpal_unit${NPalsBarCreatorNew.padZeros(Math.min(10, color), 2)}.png`;
        const item = new Sprite9(txName, size, new Rectangle(subMargins.x, subMargins.y, subMargins.x, subMargins.y));
        return item;
    }

    private static padZeros(src: number, targetLength: number): string {
        let dst = Math.round(src).toString(10);
        while (dst.length < targetLength) dst = "0" + dst;
        return dst;
    }

    createSnapshotsFromItem(item: NPalsItemBase, reverse: boolean) {
        return {
            standard: SceneGraph.snapShotWithRenderer(null, this.createFromItem(item, false, reverse)),
            selected: SceneGraph.snapShotWithRenderer(null, this.createFromItem(item, true, reverse))
        };
    }

    createFromItem(item: NPalsItemBase, selected: boolean, reverse: boolean) {
        const onRevealedBarType: BarType = "COLORS/BARS";
        return this.create({
            activeButtons: reverse ? item.maxValue - item.value : item.value,
            maxButtons: item.maxValue,
            isSelected: selected,
            reverseOrder: reverse,
            barType: (selected && reverse) ? onRevealedBarType : item.barType,
            fillInactive: reverse ? selected : false,
            extraSpaceEvery: item.chunking
        });
    }

    create(options: CreateNPalsBarOptions) {
        if (options.revealednumber == null || options.revealednumber < 0)
            options.revealednumber = options.activeButtons;
        options.reverseOrder = !options.reverseOrder; //Reverse it! :)
        let scaleY = 1.4;
        const barType = options.barType || "";
        let showColor = barType.indexOf("COLORS") > -1;
        const is2Color = barType.indexOf("2COLOR") > -1;
        if (is2Color) {
            showColor = true;
        }
        let showBars = barType.indexOf("BARS") > -1;
        let showNumbers = barType.indexOf("NUMBERS") > -1;

        if (barType.indexOf("HIDDENBARIGHT") > -1 && options.isSelected == true) { // only show bars on left side and if selected
            showBars = true;
        }
        // console.log("NPals bar", { options: options, showColor: showColor, showNumbers: showNumbers });
        options.maxButtons = options.maxButtons || 10;
        scaleY *= (options.maxButtons > 10 ? 10.0 / options.maxButtons : 1);

        const snapshotContainer = new ContainerBase();

        const background = new SimpleBitmap("fivepal_background.png");
        background.height *= scaleY;
        background.centerRegistrationPoint();
        background.position.x = background.width * 0.5;
        background.position.y = 0;
        background.alpha = options.isSelected ? 1 : 0.5;

        snapshotContainer.addChild(background);

        const margins = new Point(5, 3);
        const barSpacing = 1;
        if (options.extraSpaceEvery == null || options.extraSpaceEvery <= 0) {
            options.extraSpaceEvery = 999;
        }
        const extraSpacing = 6;
        const extraSpacingStartSide = 1;
        const numExtraSpaces = Math.floor(1.0 * (options.maxButtons - 1) / options.extraSpaceEvery);
        const barWidth = Math.round((background.width - margins.x * 2 - numExtraSpaces * extraSpacing) / options.maxButtons - barSpacing);
        const barSize = new Point(barWidth, background.height - margins.y * 2);

        const bgBounds = snapshotContainer.getLocalBounds();
        const indexAdjustForExtraSpaceIndex = extraSpacingStartSide == 1 ? 0 : (options.extraSpaceEvery - options.maxButtons % options.extraSpaceEvery);
        const fGetLoc = (barIndex: number) => {
            //return new PIXI.Point(margins.x + (barIndex + (reverseOrder ? maxButtons - activeButtons : 0)) * (barWidth + barSpacing)
            return new Point(margins.x + barIndex * (barWidth + barSpacing)
                + Math.floor((barIndex + indexAdjustForExtraSpaceIndex) / (options.extraSpaceEvery || 1)) * extraSpacing,
                bgBounds.y + margins.y);
        };
        if (options.splitBarsAtExtraSpace) {
            for (let i = 0; i < numExtraSpaces; i++) {
                const line = new Graphics();
                const loc = fGetLoc((i + 1) * options.extraSpaceEvery - indexAdjustForExtraSpaceIndex);
                loc.x -= extraSpacing / 2;
                // line.lineStyle(4, 0x000000, 0.5);
                line.setStrokeStyle({ width: 4, color: 0x000000, alpha: 0.5 });
                line.moveTo(loc.x, bgBounds.y);
                line.lineTo(loc.x, bgBounds.y + bgBounds.height);
                snapshotContainer.addChild(line);
            }
        }

        if (showBars) {
            let colorSuffix = showColor ? options.activeButtons : (options.maxButtons == 5 ? 3 : 8);
            let otherColor = options.maxButtons - colorSuffix;
            if (is2Color) {
                const numAvailableColors = 10;
                const clrBase = options.maxButtons % 9;
                let colorSelection = [clrBase, clrBase + Math.round(numAvailableColors * (options.maxButtons < 10 ? 0.5 : 0.6))];
                colorSelection = colorSelection.map(_ => (_ + numAvailableColors) % numAvailableColors + 1);
                if (!options.reverseOrder) {
                    colorSelection.reverse();
                }
                colorSuffix = colorSelection[0];
                otherColor = colorSelection[1];
            }

            const colors = [];
            for (let i = 0; i < options.activeButtons; i++) {
                colors.push(colorSuffix);
            }
            for (let i = 0; i < options.maxButtons - options.activeButtons; i++) {
                colors.push(options.fillInactive ? otherColor : 0);
            }
            if (options.reverseOrder) {
                colors.reverse();
            }
            colors.forEach((clr, i) => {
                if (clr == 0) return;
                const item = NPalsBarCreatorNew.createSprite(clr, barSize);
                item.position = fGetLoc(i);
                snapshotContainer.addChild(item);
            });
        }

        if (showNumbers == true) {
            if (options.revealednumber != options.maxButtons || showBars == false) {
                const label = new SimpleText(options.revealednumber.toString(), new TextStyle({ fontFamily: "Oswald Light", fontSize: "22px", fill: "black"})); // Styles.font_TenPalsBarNumber
                if (options.reverseOrder) {
                    label.position.x = 10;
                } else {
                    label.position.x = background.width - label.width - 10;
                }
                label.position.y = -background.height * 0.5 + 4;
                snapshotContainer.addChild(label);
            }
        }
        return snapshotContainer;
        // const data = SceneGraph.snapShotWithRenderer(null, snapshotContainer);
        // snapshotContainer.dispose();
        // return data;
    }
}
