import { Container, Graphics, Point } from "pixi.js";
import { ArrayUtils, RndUtils } from "../../logiclib/utils";


export type FractionVisualizerConfig = {
    maxWidth: number;
}
export abstract class FractionVisualizer {
    constructor(protected config: FractionVisualizerConfig) {
    }
    abstract draw(numerator: number, denominator: number): Container;

    //private tileColor = 0xFFFFFF;
    private tileColors = [0xFC9D9A, 0x6E4B43, 0xD1F2A5, 0xEEC290, 0x99B2B7];

    protected maxWidth = 100;
    protected drawFractions(numerator: number, denominator: number, graphics: Graphics, draw: (fractionPart: number, wholeIndex: number) => void) {
        const filledAlpha = 1;
        const emptyAlpha = 0;
        const filledColor = RndUtils.randomItem(this.tileColors);
        const emptyColor = 0x000000;
        const outline = 3;
        const lineColor = 0xffffff;
        const lineAlpha = 1;

        //graphics.setStrokeStyle({ width: outline, color: lineColor, alpha: lineAlpha });
        for (let u = 0; u < numerator / denominator; u++) {
            const tmpNumerator = numerator - u * denominator;
            const cells = ArrayUtils.range(0, denominator - 1).map(o => o < tmpNumerator);
            for (let j = 0; j < cells.length; j++) {
                const isFilled = cells[j];
                graphics.fill({ color: isFilled ? filledColor : emptyColor, alpha: isFilled ? filledAlpha : emptyAlpha });
                draw(j, u);
                graphics.stroke({ width: outline, color: lineColor, alpha: lineAlpha });
                graphics.fill();
            }
        }
    }
}

export class FractionPolygon extends FractionVisualizer {
    draw(numerator: number, denominator: number) {
        if (denominator < 3) throw new Error("No polygon with < 3 sides");

        const graphics = new Graphics();
        const outline = 3;
        const scale = 50;

        const step = 1 / denominator * Math.PI * 2;
        const drawPart = (index: number) => {
            let rotation = -Math.PI * 0.5 + (index * step);
            const x = outline;
            const y = outline + scale * 0.5;

            const p1 = new Point(x + Math.cos(rotation) * scale, y + Math.sin(rotation) * scale);
            rotation += step;
            const p2 = new Point(x + Math.cos(rotation) * scale, y + Math.sin(rotation) * scale);
            const p3 = new Point(x, y);
            graphics.poly([p3, p1, p2, p3], true);
        }

        this.drawFractions(numerator, denominator, graphics, drawPart);
        return graphics;
    }
}

export class FractionCircle extends FractionVisualizer {
    draw(numerator: number, denominator: number) {
        const scale = 50;
        const graphics = new Graphics();

        const dr = (i: number, wholeIndex: number) => {
            let k = ((Math.sqrt(2) - 1) / 3) * 16 / denominator;
            //For some reason two does not seem to follow the algorithm for calculating control points
            if (denominator == 2) k = 1.4;

            const step = 1 / denominator * Math.PI * 2;
            let rotation = -Math.PI * 0.5 + (i * step);
            const x = wholeIndex * (scale * 2.2);
            const y = 0;
            const origin = new Point(x, y);
            graphics.moveTo(origin.x, origin.y);

            const p1 = new Point(x + Math.cos(rotation) * scale, y + Math.sin(rotation) * scale);
            rotation += step;
            const p2 = new Point(x + Math.cos(rotation) * scale, y + Math.sin(rotation) * scale);
            graphics.lineTo(p1.x, p1.y);
            const cross1 = new Point(p1.x + (origin.y - p1.y) * k, p1.y + (p1.x - origin.x) * k);
            const cross2 = new Point(p2.x - (origin.y - p2.y) * k, p2.y - (p2.x - origin.x) * k);

            graphics.bezierCurveTo(cross1.x, cross1.y, cross2.x, cross2.y, p2.x, p2.y);
            graphics.lineTo(x, y);
        };
        this.drawFractions(numerator, denominator, graphics, dr);

        return graphics;;
    }
}

export class FractionBox extends FractionVisualizer {
    draw(numerator: number, denominator: number) {
        const scale = 50;
        const graphics = new Graphics();

        let squarestDivider = 1;
        for (let i = 1; i <= Math.sqrt(denominator); i++) {
            if (denominator % i == 0) squarestDivider = denominator / i;
        }

        const dr = (i: number, wholeIndex: number) => {
            const y = Math.floor(i / squarestDivider);
            const x = i % squarestDivider;
            graphics.rect(x * scale, y * scale + (wholeIndex * squarestDivider * scale * 1.1), scale, scale);
        };
        this.drawFractions(numerator, denominator, graphics, dr);
        return graphics;
    }
}

export class FractionVerticalBar extends FractionVisualizer {
    draw(numerator: number, denominator: number) {
        const graphics = new Graphics();
        const outline = 3;
        const height = 40;
        const scale = 40;

        const dr = (i: number, wholeIndex: number) => {
            const x = wholeIndex * (2.2 * scale);
            const y = outline + ((-denominator * 0.25) * height * 0.5) - scale * i;
            graphics.rect(x, y, height, scale);
        };
        this.drawFractions(numerator, denominator, graphics, dr);
        return graphics;
    }
}

export class FractionShortBar extends FractionVisualizer {
    public draw(numerator: number, denominator: number) {
        const graphics = new Graphics();
        const scale = 60;
        const height = 40;

        const dr = (i: number, wholeIndex: number) => {
            const x = i * scale;
            const y = height * 0.25 + wholeIndex * height;
            graphics.rect(x, y, scale, height);
        };
        this.drawFractions(numerator, denominator, graphics, dr);
        return graphics;
    }
}

export class FractionLongBar extends FractionVisualizer {
    draw(numerator: number, denominator: number): Container {
        const graphics = new Graphics();
        const height = 50
        const scale = (this.maxWidth - 60) / (Math.max(Math.ceil(numerator / denominator), 1) * denominator);

        const dr = (i: number, wholeIndex: number) => {
            const x = i * scale;
            const y = height * 0.25 + wholeIndex * height;
            graphics.rect(x, y, scale, height);
        };
        this.drawFractions(numerator, denominator, graphics, dr);
        return graphics;
    }
}
