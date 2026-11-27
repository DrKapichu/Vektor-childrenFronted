import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SignalX1 } from "../logiclib/signals";
import { IProblem } from "./GameViewBase";

export type ProblemState =
    "NONE" | "PRELOAD" | "INITIALIZE" | "ACTIVATE" | "PRE_STIMULI"
    | "STIMULI" | "POST_STIMULI" | "PRE_RESPONSE" | "RESPONSE"
    | "POST_RESPONSE" | "POST_RESPONSE_CORRECT" | "POST_RESPONSE_WRONG"
    | "INACTIVATE" | "HIDING" | "DISPOSE";

export abstract class ProblemBase extends ContainerBase implements IProblem {
    protected _completedProblem = new SignalX1<boolean>();
    get completedProblem() { return this._completedProblem.consumer; }

    hide() { this.visible = false; }
    abstract onInit(): void;
    // revealType: "NONE" | "POP" | "MOVE_UP" = "NONE";
    protected _inputEnabled = true;
    // protected status: ProblemState = "NONE";
}
