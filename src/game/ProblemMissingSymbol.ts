import { ContainerBase } from "../lib/graphics/ContainerBase";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../logiclib/controllers/agnosticGameController";

interface Stimuli {
    correctBeforeNext: boolean;
    errorHiliteType: boolean;
    hintCorrect: boolean;
    hintDelay: number;
    problemString: string;
    question: string;
    showDemoAnimation: boolean;
    showIdleHelp: boolean;
    // type: "MISSING_SYMBOL"
    useDoneButton: boolean;
}

export class ProblemMissingSymboi extends ContainerBase {
   constructor(private controller: AgnosticGameController) {
        super();
        this.controllerHookup(controller.signals);
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.add(async args => {
            const stim = args.stimuli as Stimuli;
            console.log("asd", stim);
        });
    }
}