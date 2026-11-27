export type WordStimuliType = "WORD" | "SND" | "IMG";

export interface IStringGetOptions {
    useIfNotFound?: string;
}

export class SR {
    private static _instance: SR;
    static get instance(): SR {
        if (!SR._instance) {
            SR._instance = new SR();
        }
        return SR._instance;
    }
    static get(id: string, options?: IStringGetOptions): string {
        return SR.instance.get(id, options);
    }
    static getIfExists(id: string): string {
        return SR.instance.get(id, {});
    }
    get(id: string, options?: IStringGetOptions): string {
        return id;
    }
    preferredLanguage: string = "sv-SE";
    dictionary: any;
    languageOrder: string[] = ["sv-SE"];
}
