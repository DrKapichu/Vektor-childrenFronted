import { ObjectUtils } from "../logiclib/utils";

export interface TweenerUpdateArgs {
    fract: number;
    value: number;
    elapsedSecs: number;
}
export type Transitions = "linear" | "easeOutExpo" 
| "easeOutCubic" | "easeInSine" | "easeOutElastic" | "easeInCirc" | "easeOutCirc" | "easeInOutExpo" | "easeOutQuad";
export interface TweenerOptions {
    transition?: Transitions | ((v: number) => number);
    delay?: number;
    time: number;
    onUpdate?: (args: TweenerUpdateArgs) => void,
    onComplete?: () => void;
    [x: string]: unknown; // | number | symbol
}
export interface TwOptions {
    debug?: boolean;
}

type PropertyData = {
    orgValue: any;
    // getter: () => any;
    setter: (v: any) => void;
};

export class Tweener {
    static addTween(target: Object, options: TweenerOptions, twOptions?: TwOptions) {
        const tweener = new Tweener(target, options, twOptions);
        Tweener.list.push(tweener);
        return tweener;
    }
    static removeTweens(target: Object) {
        // const toRemove = Tweener.list.filter(o => o.target === target);
        Tweener.list = Tweener.list.filter(o => o.target !== target);
    }

    private static list: Tweener[] = [];
    static tick(delta: number) {
        for (const tw of Tweener.list) {
            tw.tick(delta);
        }
    }

    
    private elapsed: number = 0;
    private delay: number;
    private time: number;
    // private orgValues: {[key: string]: any} = {};
    private propData: {[key: string]: PropertyData} = {};
    private valueFunc: (v: number) => number = v => v;
    private finished = false;

    get fraction() { return (this.elapsed - this.delay) / (this.time); } // - this.delay
    get timeLeft() { return this.time - (this.elapsed - this.delay); }
    changeSpeed(factor: number) {
        const newTimeLeft = this.timeLeft * factor;
        // TODO: 
        this.time = this.time * 1;
        this.elapsed = this.elapsed * 1;
    }

    // static xx = new Map<Transitions, (v: number) => number>([
    //     ["linear", v => v]
    // ]);
    static valueFuncs = {
        // https://easings.net/
        linear: (t: number) => t,
        easeOutExpo: (t: number) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t), // 1.001 *(-Math.pow(2, -10 * t) + 1), // (t==d) ? b+c : c * 1.001 *(-Math.pow(2, -10 * t/d) + 1) + b;
        easeOutCubic: (t: number) => 1 - Math.pow(1 - t, 3),
        easeOutElastic: (t: number) => {
            const c4 = (2 * Math.PI) / 3;
            return t === 0
                ? 0
                : t === 1
                    ? 1
                    : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
        },
        
        easeInSine: (t: number) => 1 - Math.cos((t * Math.PI) / 2),
        easeInCirc: (t: number) => 1 - Math.sqrt(1 - Math.pow(t, 2)),
        easeOutCirc: (t: number) => Math.sqrt(1 - Math.pow(t - 1, 2)),

        easeInOutExpo: (t: number) => 
            t === 0
                ? 0
                : t === 1
                    ? 1
                    : t < 0.5
                        ? Math.pow(2, 20 * t - 10) / 2
                        : (2 - Math.pow(2, -20 * t + 10)) / 2,
        easeOutQuad: (t: number) => 1 - Math.pow(1 - t, 3), // TODO: this is just a copy of easeOutCubic
    }

    private constructor(private target: Object, private options: TweenerOptions, private twOptions?: TwOptions) {
        const reserved = ["transition", "delay", "time", "onUpdate", "onComplete"];
        this.delay = options?.delay || 0;
        this.time = options?.time || 1;

        this.valueFunc = typeof options.transition === "function"
            ? options.transition
            : Tweener.valueFuncs[options.transition || "easeOutExpo"] || Tweener.valueFuncs["easeOutExpo"]; //linear

        const keys = Object.keys(options || {}).filter(o => reserved.indexOf(o) < 0);

        for (const key of keys) {
            const setter = ObjectUtils.getValueSetter(this.target, key);
            if (!setter) {
                if (this.twOptions?.debug) {
                    // TODO: how to dynamically call setters?
                    console.log("Tw null", key, this.target.constructor);
                }    
                continue;
            }
            const getter = ObjectUtils.getValueGetter(this.target, key, <any>null);
            let org = getter();
            // let org = (<any>this.target)[key];
            if (org == null) {
                const descr = ObjectUtils.getPropertyDescriptor(this.target, key, true);
                console.log("descr", descr, getter, descr?.get && descr?.get.apply(this.target));
                continue;
            }
            if (typeof org === "object" && Object.keys(org).indexOf("_x") >= 0) {
                // pixi scale can be set as scalar but getter returns {x:, y:}
                // console.log("adasda", org);
                org = org["_x"];
            }
            const anyOptions = options as any;
            if (typeof org != "number" || typeof anyOptions[key] != "number") 
                throw new Error(`Cannot interpolate ${key}: org=${org} target=${anyOptions[key]}`);
            if (this.twOptions?.debug) {
                console.log("Tw key", key, typeof org);
            }
            this.propData[key] = { orgValue: org, setter: setter };
            // if (org != null) this.orgValues[key] = org;
        }
        if (Object.keys(this.propData).length === 0) {
            //console.error("Nothing to interpolate", options, target);
        }
    }

    tick(deltaSeconds: number) {
        if (this.finished) return;

        this.elapsed += deltaSeconds;

        if (this.delay && this.elapsed < this.delay) return;

        let fract = this.fraction;
        if (fract >= 1) {
            fract = 1;
            this.finished = true;
        }

        // if (this.twOptions?.debug) {
        //     console.log("TwD", fract);
        // }

        const value = this.valueFunc(fract);
        for (const key of Object.keys(this.propData)) {
            const data = this.propData[key];
            const org = data.orgValue;
            const target = (<any>this.options)[key];
            if (typeof org == "number" && typeof target == "number") {
                const interpolated = (target - org) * value + org;
                data.setter(interpolated);
                //(<any>this.target)[key] = interpolated;
            } else {
                console.warn("cannot interpolate", org, target);
            }
        }

        this.options.onUpdate && this.options.onUpdate({ fract: fract, value: value, elapsedSecs: this.elapsed });
        if (this.finished) this.options.onComplete && this.options.onComplete();
    }

    dispose() {
        const index = Tweener.list.indexOf(this);
        if (index >= 0) {
            Tweener.list.splice(index, 1);
        }
    }
}
