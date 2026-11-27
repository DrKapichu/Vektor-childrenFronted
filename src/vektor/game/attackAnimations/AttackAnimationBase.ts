import { Point } from "pixi.js";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { Signal } from "../../../lib/Signal";

export class AttackAnimationBase extends ContainerBase {
    public reachedTarget = new Signal();

    constructor(public source: ContainerBase,
                public target: ContainerBase,
                public power = 0.5,
                public onComplete?:() => void) {
        super ();

        this.once("added", () => this.addAttackEffect())
    }

    private zeroPoint = new Point();
    protected get sourcePos() {
        return this.toLocal(this.zeroPoint, this.source);
    }

    protected get targetPos() {
        let isOnStage = true;
        if (!this.target || !this.target.parent) { //TODO: shouldn't happen
            isOnStage = false;
        } else {
            try {
                const g = this.target.toGlobal(this.zeroPoint);
                if (g.y <= 0) {
                    isOnStage = false;
                }
            } catch (err) {
                isOnStage = false;
            }
        }
        return isOnStage ? this.toLocal(this.zeroPoint, this.target) : this.zeroPoint;
    }

    addAttackEffect() { }

    // public update(delta: number){
    // }

    public dispose(){
        super.dispose();
        this.source.dispose();
        this.target.dispose();
        // DoLater.removeAllObjectFunctions(this);

        if (this.onComplete){
            this.onComplete();
            this.onComplete = undefined;
        }
    }
}
