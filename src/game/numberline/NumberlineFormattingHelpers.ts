import { MathUtils } from "../../logiclib/utils";


export class NumberlineFormattingHelpers {
    public static getFractionString(value: number, decimals: number, fraction: number) {
        const toLocStr = (v: number, d: number) => NumberlineFormattingHelpers.toLocStr(v, d);
        if (typeof decimals == "string") {
            const minmax = (<string><any>decimals).split("-").map(o => Number(o));
            if (minmax.length == 1) minmax.push(minmax[0]);
            const valToFix = Number((value * fraction).toFixed((minmax[1])));
            const valueDecimals = MathUtils.limitRange(this.decimalPlaces(valToFix), minmax[0], minmax[1]);
            const fractionDecimals = MathUtils.limitRange(this.decimalPlaces(fraction), minmax[0], minmax[1]);
            return `${toLocStr(valToFix, valueDecimals)} / ${toLocStr(fraction, fractionDecimals)}`;
        }
        return `${toLocStr(value * fraction, decimals)} / ${toLocStr(fraction, decimals)}`;
    }

    private static toLocStr(v: number, minDigits: number, maxDigits?: number) {
        const lang = "sv"; //TODO: SR.instance.preferredLanguage;
        return v.toLocaleString(lang, { maximumFractionDigits: minDigits, minimumFractionDigits: maxDigits == null ? minDigits : maxDigits });
    }

    public static getNumberString(value: number, decimals: number, fraction: number): string {
        const toLocStr = (v: number, d: number) => NumberlineFormattingHelpers.toLocStr(v, d);
        if (fraction > 1) {
            return this.getFractionString(value, decimals, fraction);
        }

        if (typeof decimals == "string") {
            const minmax = (<string><any>decimals).split("-").map(o => Number(o));
            if (minmax.length == 1)
                return toLocStr(value, minmax[0]);
            const valToFix = Number(value.toFixed((minmax[1])));
            const valueDecimals = MathUtils.limitRange(this.decimalPlaces(valToFix), minmax[0], minmax[1]);
            return toLocStr(valToFix, valueDecimals);
        }
        return toLocStr(value, decimals);
    }

    public static decimalPlaces(num: number) {
        const match = ('' + num).match(/(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/);
        return !match ? 0 : Math.max(0, (match[1] ? match[1].length : 0) - (match[2] ? +match[2] : 0));
    }
}
