interface SessionInfo {
    username: string;
    lastLogin: number;
    touched: number;
}

class StorageKeys {
    static latestSession = "latestSession";
}
// interface Config {
//     username: string;   
// }

export class LocalStorageTracker {
    private currentSessionInfo?: SessionInfo;
    private timerHandle?: number;

    constructor() {
    }

    trackUser(username: string) {
        if (username) {
            this.currentSessionInfo = {
                username: username,
                lastLogin: Date.now(),
                touched: 0
            };
            this.enabled = true;
        } else {
            this.currentSessionInfo = undefined;
            this.enabled = false;
        }
    }

    set enabled(value: boolean) {
        if (this.timerHandle) {
            clearInterval(this.timerHandle);
        }
        if (value) {
            this.touch();
            this.timerHandle = setInterval(() => {
                this.touch();
            }, 10 * 1000);
        }
    }

    touch() {
        if (!this.currentSessionInfo) return;

        const data = { ...this.currentSessionInfo, touched: Date.now() }
        try {
            localStorage.setItem(StorageKeys.latestSession, JSON.stringify(data));
        } catch (err) {
            console.error("localStorageTracker", err);
        }
    }

    getLatestSession() {
        const data = localStorage.getItem(StorageKeys.latestSession);
        if (data) {
            const parsed = JSON.parse(data) as SessionInfo;
            if (parsed.username) {
                return parsed;
            }
        }
        return null;
    }
}