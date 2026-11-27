import { ApiException, IExtendedError } from "./logiclib/nswagclient";

export interface ExtendedError extends IExtendedError {
    username?: string;
    message?: string;
    name?: string;
    columnNumber?: number,
    lineNumber?: number,
    fileName?: string;
    stack?: string;
    cause?: unknown;
    httpStatus?: number;
    httpResponse?: { [key: string]: any } | string;
    httpHeaders?: { [key: string]: any };
}
export enum SeverityLevel {
    information,
    warning,
    error,
    critical
}

export interface NotificationItem {
    createdAt: Date;
    text: string;
    details?: { [key: string]: string };
    severity?: SeverityLevel;
    data?: any;
    color?: string;
}

export class ErrorHandling {
    static getErrorObject(err: unknown): IExtendedError {
        const result = <ExtendedError>{ message: undefined, httpStatus: undefined, name: undefined, stack: undefined };
        
        if (err == null) {
            
        } else if (typeof err === "object") {
            if (err instanceof ApiException) {
                console.log("ApiException", JSON.stringify(err));
                result.message = err.message;
                result.name = err.name;
                result.httpStatus = err.status;
                result.stack = err.stack;
                result.cause = err.cause;
                if (err.response.startsWith("{")) {
                    // type, title, status, traceId
                    const errorDetails = JSON.parse(err.response);
                    result.httpResponse = errorDetails;
                    if (!!errorDetails.title) {
                        result.message = errorDetails.title;
                    }
                } else if (err.response.length > 0) {
                    result.httpResponse = err.response;
                }

            } else if (err instanceof Error) {
                result.message = err.message;
                result.name = err.name;
                result.stack = err.stack;
                result.cause = err.cause;
                console.log("Error", err, result);
            } else {
                result.message = `${err}`;
                console.log("fallback", err, typeof err, `${err}`, JSON.stringify(err));
            }
            const untyped = <any>err;
            if (untyped.columnNumber && typeof untyped.columnNumber === "number") result.columnNumber = untyped.columnNumber;
            if (untyped.lineNumber && typeof untyped.lineNumber === "number") result.lineNumber = untyped.lineNumber;
            if (untyped.fileName) result.fileName = untyped.fileName;
        } else if (typeof err === "string") {
            result.message = err;
        }

        return result;
    }

    static setupTopLevelErrorHandling(root: typeof globalThis | Window, onError: (err: IExtendedError) => void ) {
        root.onunhandledrejection = e => {
            const ee = ErrorHandling.getErrorObject(e.reason);
            onError(ee);
        };
        const xonunhandledrejection = (e: PromiseRejectionEvent) => {
            let notification: NotificationItem | undefined;
            if (!!e.reason) {
                let statusPrefix = "";
                let message = "Unknown";
                let details: { [key: string]: string } = {};

                //TODO: use const parsed = ErrorHandling.getErrorObject(e.reason);
                if (e.reason instanceof Error) {
                    message = e.reason.message;
                    if (e.reason instanceof ApiException) {
                        if (e.reason.status === 401) {
                            return;
                        } else if (e.reason.status === 404) {
                            console.log("404!");
                            notification = { text: "Not found", severity: SeverityLevel.warning, createdAt: new Date(Date.now()) };
                        } else {
                            let s = e.reason.status;
                            if (e.reason.response.startsWith("{")) {
                                const errorDetails = JSON.parse(e.reason.response);
                                message = errorDetails.title;
                                if (errorDetails.status) s = errorDetails.status;
                                details["details"] = errorDetails.details;
                            } else {
                                message = e.reason.response;
                            }
                            statusPrefix = `${s}: `;
                            details["status"] = s.toString();
                        }
                    }
                    details["stack"] = e.reason.stack ?? "";
                } else if (typeof e.reason === "string") {
                    message = e.reason;
                }
                notification = { text: `${statusPrefix}${message}`, data: e.reason, details: details, severity: SeverityLevel.error, createdAt: new Date(Date.now()) };
            } else {
                notification = { text: typeof e === "string" ? e : "Unknown", data: e, severity: SeverityLevel.error, createdAt: new Date(Date.now()) };
            }

            if (notification) {
                onError({ message: notification.text, cause: notification.data });
            }
        }
    }
}
