import { TextStyle } from "pixi.js";
import { DoLater } from "../lib/DoLater";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { ClickableBehavior } from "../lib/graphics/behaviors/ClickableBehavior";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { RevealEffect } from "./effects/ParticleExplosion";

export class CountDown extends ContainerBase {
    private textLabel?: SimpleText;

    constructor (private counter = 5, private onReady: () => void){
        super();

        const clickCompontent = new ClickableBehavior(this, this);
        clickCompontent.clicked.add(()=> this.onComplete());
        //this.components.addComponent(clickCompontent);

        this.next();

        // if(App.instance.urlParameters.nocountdown){
        //     new DoLater(this, this.onComplete, 0);
        // }
    }

    private next() {
        this.counter--;
        // console.log("CountDown next", this.counter);

        if (this.textLabel) {
            this.textLabel.dispose();
            this.textLabel = undefined;
        }

        if (this.counter > 0) {
            const countString = `${this.counter}`; // - 1
            let soundName = "";
            if (this.counter == 3) {
                soundName = "ready";
            };
            if (this.counter == 2) {
                soundName = "set";
            };
            if (this.counter == 1) {
                soundName = "go";
            };
            if (countString) {
                this.textLabel = new SimpleText(countString, new TextStyle({
                    fontFamily: "Oswald Regular",
                    fontSize: "120px",
                    fill: "white",
                    dropShadow: {
                        angle: Math.PI / 4,
                        distance: 4,
                        color: "rgba(0,0,0,0.5)"
                    }
                }));
                this.textLabel.pivot.x = this.textLabel.width * 0.5;
                this.textLabel.pivot.y = this.textLabel.height * 0.3;
                this.addChild(this.textLabel);

                new RevealEffect(this.textLabel, 0, "POP", false);
                // SoundManager.instance.playEffect("countdown_"+soundName);
            }

            new DoLater(this, this.next, 1000);
        } else {
            this.onComplete();
        }
    }

    private onComplete() {
        if (this.onReady != null) {
            this.onReady();
        }
        this.dispose();
    }

    dispose() {
        super.dispose();
        DoLater.removeAllObjectFunctions(this);
        // this.onReady = null;
        // this.textLabel = null;
    }
}
