import { Container } from "pixi.js";

export class CameraShake {
    public static instance?: CameraShake;

    private startX: number;
    private startY: number;
    // private startTime: number;

    constructor (private target: Container, private size = 30, private decay = 0.13) {
        if (CameraShake.instance){
            CameraShake.instance.dispose();
        }

        CameraShake.instance = this;

        this.startX = this.target.x;
        this.startY = this.target.y;
        // this.startTime = Date.now();
    }

    public update(delta: number){
        this.size *= (1 - this.decay);
        if (this.size < 0.1) {
            this.dispose();
            return;
        }
        this.target.x = this.startX + this.size * -0.5 + Math.random() * this.size;
    }

    public resetStartPosition() {
        this.target.x = this.startX;
        this.target.y = this.startY;
    }

    public dispose(){
        this.resetStartPosition ()
        if(CameraShake.instance == this) {
            CameraShake.instance = undefined;
        }
    }
}
