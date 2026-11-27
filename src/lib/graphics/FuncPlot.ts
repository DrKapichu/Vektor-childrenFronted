import { Graphics, Rectangle } from "pixi.js";
import { ArrayUtils } from "../../logiclib/utils";

export type FuncPlotOptions = {
    minX?: number;
    maxX?: number;
    steps?: number;
    rect?: Rectangle;
}
export class FuncPlot {

    static evaluate(func: (x: number) => number, steps = 100, minX = 0, maxX = 1) {
        const xDiff = maxX - minX;
        const xValues = ArrayUtils.range(0, steps - 1)
            .map(i =>  i * xDiff / steps + minX);
        const yValues = xValues.map(func);

        const minY = Math.min(...yValues);
        const maxY = Math.max(...yValues);

        return { x: { values: xValues, min: minX, max: maxX },
                 y: { values: yValues, min: minY, max: maxY }
            };
    }

    static plot(func: (x: number) => number, gfx: Graphics, options?: FuncPlotOptions) {
        const result = FuncPlot.evaluate(func, options?.steps, options?.minX || 0, options?.maxX || 1)
        const rect = options?.rect || new Rectangle(0, 0, 100, 100);
        console.log("res", result);
        const xFact = rect.width / (result.x.max - result.x.min);
        const xStart = rect.left;
        const yFact = rect.height / (result.y.max - result.y.min);
        const yStart = rect.bottom;
        gfx.moveTo(xStart, yStart);
        for (let i = 0; i < result.x.values.length; i++) {
            console.log(
                xStart + result.x.values[i] * xFact,
                yStart - result.y.values[i] * yFact
            );
            gfx.lineTo(
                xStart + result.x.values[i] * xFact,
                yStart - result.y.values[i] * yFact);
        }
    }
}