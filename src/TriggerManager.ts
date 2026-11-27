import { Container } from "pixi.js";
import { TriggerActionData } from "./logiclib/nswagclient";
import { ServiceProvider } from "./logiclib/serviceProvider";
import { MagicCutSceneTriggerAction, NewItemTriggerAction } from "./vektor/MagicCutSceneTriggerAction";


export class TriggerManager {
    private static localTriggered: string[] = []; // keep local record of triggered so we don't play again if server comm problem
    async check(onComplete: () => void) {
        //if (!parent) parent = App.instance.stage;
        const triggered = await ServiceProvider.instance.apiWrapper.checkTriggers();
        if (triggered) {
            console.log("Triggered", triggered);
            for (const t of triggered.filter(o => o.id && TriggerManager.localTriggered.indexOf(o.id) < 0)) {
                let container = this.instantiate(t, onComplete);
                if (t.id) TriggerManager.localTriggered.push(t.id);
                if (container) {
                    return container;
                }
            }
        }
        return null;
    }

    private instantiate(data: TriggerActionData, onComplete: () => void): Container | null {
        switch (data.type) {
            case "MagicCutSceneTriggerAction":
                return new MagicCutSceneTriggerAction(data.properties, onComplete);
            case "NewItemTriggerAction":
                return new NewItemTriggerAction(data.properties);
            default:
                return null;
        }
    }
}
