import { CameraShake } from "../../CameraShake";
import { DoLater } from "../../../lib/DoLater";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { AttackAnimationBase } from "./AttackAnimationBase";

export class AttackAnimationNull extends AttackAnimationBase {
    constructor(source: ContainerBase,
        target: ContainerBase,
        power = 0.5,
        onComplete?: () => void) {
        super(source, target, power, onComplete);
    }

    public addAttackEffect() {
        super.addAttackEffect();
        if (this.parent) new CameraShake(this.parent, 5 + 75 * this.power);

        const duration = 0.01;
        new DoLater(this, this.dispose, duration + 0.05);
        new DoLater(this, () => { this.reachedTarget.dispatch(); }, duration);
    }

    public dispose() {
        super.dispose();
    }
}