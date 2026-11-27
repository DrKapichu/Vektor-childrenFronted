export type Lap = { start: number, stop?: number };

export class Stopwatch {
    private laps: Lap[] = [];
    constructor() {
    }

    get elapsed() {
        return this.laps.map(o => (o.stop || Date.now()) - o.start).reduce((p, c) => p + c, 0);
    }

    private getLast() {
        if (this.laps.length) return this.laps[this.laps.length - 1];
        return undefined;
    }

    start() {
        const last = this.getLast();
        if (last && last.stop == null) return;
        this.laps.push({ start: Date.now() });
    }
    stop() {
        const last = this.getLast();
        if (last == null || last.stop != null) return;
        last.stop = Date.now();
    }
}

// export class Stopwatch {
//     private _running = false;
//     get running() { return this._running; }
//     private byId = new Map<string, Lap[]>();

//     start(id?: string) {
//         id = id || "";
//         if (this.byId.has(id)) {
//             this.byId.get(id)!.push({ start: Date.now() });
//         } else {
//             this.byId.set(id, [{start: Date.now() }]);
//         }
//     }

//     reset(id?: string) {
//         if (id == null) {
//             this.byId = new Map<string, Lap[]>();
//         } else {
//             this.byId.set(id, []);
//         }
//     }

//     get elapsed() {
//         let total = 0; 
//         for (const kv of this.byId) {
//             total += this.getSum(kv[1]);
//         }
//         return total;
//     }

//     private getSum(laps: Lap[]) {
//         return laps.map(o => o.stop || Date.now() - o.start).reduce((p, c) => p + c, 0);
//     }

//     getElapsed(id: string) {
//         const laps = this.byId.get(id);
//         if (!laps) return undefined;
//         return this.getSum(laps);
//     }
// }
