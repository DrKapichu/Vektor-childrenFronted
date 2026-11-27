
export class DoLater {
    private isActive = true;
    private timeoutWhen: number;
    constructor(private targetObject: Object, private targetFunction: Function, delayMs: number) {
        this.timeoutWhen = DoLater.time + delayMs;
        DoLater.list.push(this);
        //setTimeout(() => this.onTimer(), delay * 1000);
        //this.onTimer();
    }
    dispose() {
        DoLater.removeFromList(this);
        this.isActive = false;
        // this.targetObject = null;
        // this.targetFunction = null;
    }
    onTimer() {
        if (this.isActive == true) {
            this.targetFunction.call(this.targetObject);
        }
        this.dispose();
    }
    private static list: DoLater[] = [];
    static removeFromList(target: Object) {
        for (let i = DoLater.list.length - 1; i >= 0; i--) {
            if (DoLater.list[i] == target) {
                DoLater.list.splice(i, 1);
                return;
            }
        }
    }
    static clearCallsToFunction(target: Object, targetFunction: Function) {
        //TODO: remove from DoLater.list
    }
    static removeAllObjectFunctions(target: Object) {
        for (let item of DoLater.list) {
            if (item.targetObject == target) {
                item.dispose();
            }
        }
        // for (let i = DoLater.list.length - 1; i > -1; i--)
        //     if (DoLater.list[i].targetObject == target)
        //         DoLater.list[i].dispose();
    }
    private static time: number = 0;
    static tick(elapsed: number) {
        DoLater.time += elapsed;
        // console.log("DoLater", DoLater.time);
        const toActivate = DoLater.list.filter(o => o.timeoutWhen < DoLater.time);
        for (let item of toActivate) {
            // console.log("DoLater activate", item);
            item.onTimer();
        }
    }

    static delay(ms: number) {
        return new Promise<void>((res, rej) => {
            setTimeout(() => res(), ms);
        });
    }
}
