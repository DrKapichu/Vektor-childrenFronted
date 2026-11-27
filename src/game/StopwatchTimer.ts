import { Stopwatch } from "../lib/Stopwatch";

export class StopwatchTimer {
    private stopwatch = new Stopwatch();
    private _estimatedTotalTime?: number;
    private calledOnComplete = false;

    constructor(private updateFract: (fract: number) => void, private onComplete? : () => void) {
    }

    set estimatedTotalTime(value: number) {
        this.calledOnComplete = false;
        if (value != this._estimatedTotalTime && this._estimatedTotalTime != null) {
            // TODO: adjust
            console.log("estTotalTime adjust", value, this.estimatedTotalTime);
        }
        this._estimatedTotalTime = value;
    }

    update() {
        if (this._estimatedTotalTime == null) return; 
        const fractDone = this.fractionComplete;
        this.updateFract(fractDone);
        if (fractDone >= 1 && !this.calledOnComplete) {
            this.calledOnComplete = true;
            if (this.onComplete) this.onComplete();
        }
    }

    start() { this.stopwatch.start(); }
    stop() { this.stopwatch.stop(); }
    get elapsed() { return this.stopwatch.elapsed; }
    get fractionComplete() { return this._estimatedTotalTime == null ? 0 : this.stopwatch.elapsed / 1000 / this._estimatedTotalTime; }
}