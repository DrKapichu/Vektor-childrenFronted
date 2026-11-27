import { Container, Point } from "pixi.js";
import { Signal } from "../../Signal";
import { BehaviorBase } from "./BehaviorBase";


export class FollowTargetsBehavior extends BehaviorBase {
    currectPointIndex = 0;
    speedX = 0;
    speedY = 0;
    accelerationFactor = 0.1;
    airResistance = 0.85;
    pathDistanceThreshold = 80;
    endDistanceThreshold = 30;
    completed = new Signal();

    constructor(parent: Container, private target: Container, private targetPointList: Point[]) {
        super(parent);
        this.target.interactive = true;
    }

    update(delta: number) {
        this.speedX *= this.airResistance;
        const xSpeedThreshold = this.speedX * 4;
        if (this.target.x + xSpeedThreshold < this.targetPointList[this.currectPointIndex].x) {
            this.speedX += this.accelerationFactor * delta;
        } else if (this.target.x + xSpeedThreshold > this.targetPointList[this.currectPointIndex].x) {
            this.speedX -= this.accelerationFactor * delta;
        }
        const ySpeedThreshold = this.speedY * 10;
        if (this.target.y + ySpeedThreshold < this.targetPointList[this.currectPointIndex].y) {
            this.speedY += this.accelerationFactor * delta;
        } else if (this.target.y + ySpeedThreshold > this.targetPointList[this.currectPointIndex].y) {
            this.speedY -= this.accelerationFactor * delta;
        }

        this.target.x += this.speedX;
        this.target.y += this.speedY;
        const targetDistance = Math.abs(this.target.x - this.targetPointList[this.currectPointIndex].x) + Math.abs(this.target.y - this.targetPointList[this.currectPointIndex].y);
        if (this.currectPointIndex < this.targetPointList.length - 1) {
            if (targetDistance < this.pathDistanceThreshold) {
                this.currectPointIndex++;
            }
        } else {
            if (targetDistance < this.endDistanceThreshold) {
                this.completed.dispatch(this.target);
                this.dispose();
            }
        }
    }
    dispose() {
        super.dispose();
        this.targetPointList = [];
        if (this.completed) {
            this.completed.dispose();
            // this.completed = null;
        }
    }
}
