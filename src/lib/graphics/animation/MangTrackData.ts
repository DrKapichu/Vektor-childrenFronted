import { TriggerData, AnimData } from "./AnimData";


export class MangTrackData {
    public animationLength: number = 0;
    public triggers: TriggerData[] = [];
    public decimalsMultiplier: number = 1;

    constructor(public animationName: string) {
    }

    public fromJson(obj: AnimData) {
        this.decimalsMultiplier = obj.decimalsMultiplier;
        this.animationLength = obj.length / this.decimalsMultiplier;
        if (obj.triggers) {
            this.triggers = obj.triggers;
        }
    }
}
