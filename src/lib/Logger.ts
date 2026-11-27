export type LogLevel = "debug" | "info" | "warn" | "error" | "critical";
export class Logger {
    private static _instance: Logger;
    static get instance() {
        if (!Logger._instance) {
            Logger._instance = new Logger();
        }
        return Logger._instance;
    }
    static log(level: LogLevel,...args: any[]) { Logger.instance.log(level, ...args); }
    static info(...args: any[]) { Logger.instance.info(...args);  }
    static warn(...args: any[]) { Logger.instance.warn(...args);  }
    static error(...args: any[]) { Logger.instance.error(...args);  }
    log(level: LogLevel, ...args: any[]) {
        if (level == "debug" || level == "info")
            console.log(...args);
        else if (level == "warn")
            console.warn(...args); // throw new Error(`${args}`);
        else
            console.error(...args);
    }
    info(...args: any[]) { this.log("info", args) }
    warn(...args: any[]) { this.log("warn", args) }
    error(...args: any[]) { this.log("error", args) }
}
