import { Graphics, Point } from "pixi.js";
import { ContainerBase } from "../../../lib/graphics/ContainerBase";
import { AttackAnimationBase } from "./AttackAnimationBase";
import { DoLater } from "../../../lib/DoLater";
import { RndUtils } from "../../../logiclib/utils";
import { CameraShake } from "../../CameraShake";
import { Flare } from "../../Flare";

export class AttackAnimationElectric extends AttackAnimationBase {
    private graphics?: Graphics;
    private flareColor = 0xffffff;
    private targetFlare?: Flare;

    constructor(source: ContainerBase,
                target: ContainerBase,
                power = 0.5,
                onComplete?:() => void,
                private colorName="green" ) {
        super (source, target, power, onComplete);

        if (this.colorName="green") {
            this.flareColor=0x99ffdd;
        }
        this.waveOffset = Math.random()*99;
    }

    public addAttackEffect(){
        this.graphics = new Graphics();
        this.graphics.blendMode = "add";;
        this.addChild(this.graphics);


        this.targetFlare = new Flare(80, this.colorName);
        this.targetFlare.position = this.targetPos;
        this.targetFlare.alpha = 0;
        this.addChild(this.targetFlare);

        // const startsounds = [ "attack_electricity_start"];
        // SoundManager.instance.playEffect(Misc.randomItem(startsounds));
        super.addAttackEffect();

        new DoLater(this, this.dispose, 0.3 + 0.7 * this.power);

        if (this.parent) new CameraShake(this.parent, 5+45*this.power);

        this.reachedTarget.dispatch();
    }

    private positionList=[0,0,0,0,0,0,0,0,0,0,0,0]
    private waveOffset=0;
    private lastPos=new Point();
    public update(delta: number){
        if (!this.source || !this.source.parent) {
            return;
        }
        let targetPos = this.targetPos;
        if (targetPos.x == 0 && targetPos.y == 0) {
            targetPos = this.lastPos;
        }
        this.lastPos.x = targetPos.x;
        this.lastPos.y = targetPos.y;

        if (this.targetFlare) {
            this.targetFlare.alpha = 1;
            this.targetFlare.rotation = RndUtils.randomRange(0,360);
            this.targetFlare.x = targetPos.x;
            this.targetFlare.y = targetPos.y;
            this.targetFlare.scale = 0.3 + 0.6 * this.power + (0.2 + 0.6 * this.power) * Math.random();
        }

        if (this.graphics) {
            this.graphics.clear();
            this.graphics.setStrokeStyle({ width: Math.round( 2 + this.power * 2), color: this.flareColor, alpha: 0.5});

            const numLines = Math.round(2+this.power*3); // big attack have more lines
            const numSections = 15;
            const waveHeight = 15 + this.power * 5; // big attack has larger wave height
            const lineSpread = 20 + 0*this.power;

            this.waveOffset += 0.20;

            const sourcePos = this.sourcePos;
            for (let i = 0; i < numLines; i++) {
                this.graphics.moveTo(sourcePos.x, sourcePos.y);

                let yVal=0;
                for (let j = 1; j < numSections; j++) {
                    const ratio = 1 / numSections;
                    const waveFactor = waveHeight * Math.sin(this.waveOffset + j * 0.3);

                    if (i == 0) {
                        yVal = waveFactor;
                        this.positionList[j] = yVal;
                    }
                    yVal = this.positionList[j] + Math.random() * lineSpread - lineSpread * 0.5;
                    yVal = yVal * Math.abs(Math.sin(j * ratio * Math.PI)); // limit to curve shaped envelope

                    if (Math.random() < 0.05) {
                        yVal = yVal * 2;
                    }
                    yVal += i * 1;

                    this.graphics.setStrokeStyle({ width: Math.round(2+this.power*2), color: this.flareColor, alpha: j * ratio});
                    this.graphics.lineTo(sourcePos.x*(1-(j*ratio)) + targetPos.x* ((j*ratio)), sourcePos.y*(1-(j*ratio)) + targetPos.y* ((j*ratio)) + yVal);
                }
                this.graphics.lineTo(targetPos.x, targetPos.y );
            }
        }
    }

    public dispose(){
        super.dispose();
    }
}
