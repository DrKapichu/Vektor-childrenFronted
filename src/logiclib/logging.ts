export type LogLevel = "log" | "warn" | "error";
export type LogItem = { 
    level: LogLevel,
    time: number,
    data: any[],
};

export class LoggingTools {
    static items: LogItem[] = [];

    private static originals: { type: LogLevel, func: (data: any[]) => void}[] = [];
    static clearHistory() {
        this.items = [];
    }
    static init() {
        if (!this.originals.length) {
            this.originals = [
                { type: "log", func: console.log },
                { type: "warn", func: console.warn },
                { type: "error", func: console.error },
            ];
            // console.log = args => this.log("log", args);
            console.warn = args => this.log("warn", args);
            console.error = args => this.log("error", args);
        }
    }
    static onLog?: (item: LogItem) => void;
    static log(level: LogLevel, ...data: any[]) {
        const foundOrg = this.originals.find(o => o.type == level);
        if (foundOrg) {
            foundOrg.func(data);
        } else {
        }

        // const err = data.find(o => o instanceof Error);
        // if (err) {
        //     console.table(err.stack);
        // }

        const item = { level: level, time: Date.now(), data: data };
        if (this.onLog)
            this.onLog(item);
        this.items.push(item);
    }

    // static reroute(func: (...data: any[]) => void) {
    //     const org = func;
    //     return (...data: any[]) => {
    //         func(data);
    //     };
    //     // const consoleLogOrg = console.log;
    //     // return (...data: any[]) => {
    //     //     consoleLogOrg(data);
    //     // };
    // }
}