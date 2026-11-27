import { Point } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { DialogBase } from "../ui/DialogBase";
import { Tweener } from "../lib/Tweener";
import { RevealEffect } from "../ui/effects/ParticleExplosion";
import { Trigonometry } from "../utilsPixi";
import { ThemeManager } from "../ThemeManager";

export class TimeIsUpDialog extends DialogBase {
    constructor(private closeCallBack?: () => void){
        super(0.2, 0.4, false);
    }

    preload() {
        this.assetsToLoad.push("/ui/done_for_today/doneForTodayAssets.json");
        super.preload();
    }

    public addContent() {
        this.content.align = "CENTER";
        this.content.autoUpdate = false;
        // const maxWidth = Math.min(App.instance.rendererManager.stageWidth * 0.7, 600);

        const animationContainer = new ContainerBase();
        this.content.addChild(animationContainer);

        const clock = new SimpleBitmap("done_today_clock01.psd");
        clock.scale = 0.5;
        clock.alpha = 0.3;
        clock.anchor = new Point(0.5, 0.5);
        clock.x = clock.width * 0.5;
        clock.y = clock.height * 0.5;
        animationContainer.addChild(clock);

        const longHand = new SimpleBitmap("done_today_long_hand01.psd");
        longHand.scale = 0.5;
        longHand.anchor = new Point(0.5, 0.5);
        longHand.x = clock.width * 0.5;
        longHand.y = clock.height * 0.5;
        longHand.rotation = Trigonometry.degreeToRadian(360 / 12 * 0);
        animationContainer.addChild(longHand);
        Tweener.addTween(longHand, {time: 1.5, transition:"linear", rotation:Trigonometry.degreeToRadian(360 / 12 * 12)});

        const shortHand = new SimpleBitmap("done_today_long_hand01.psd");
        shortHand.scale = 0.5;
        shortHand.anchor = new Point(0.5, 0.5);
        shortHand.x = clock.width * 0.5;
        shortHand.y = clock.height * 0.5;
        shortHand.rotation = Trigonometry.degreeToRadian(360/12*2);
        animationContainer.addChild(shortHand);
        Tweener.addTween(shortHand, {time: 1.5, transition:"linear", rotation: Trigonometry.degreeToRadian(360 / 12 * 3)});

        const checkBox = new SimpleBitmap("done_today_checkbox01.psd");
        checkBox.scale = 0.5;
        checkBox.centerRegistrationPoint();
        checkBox.x = clock.width * 0.5;
        checkBox.y = clock.height * 0.5;
        animationContainer.addChild(checkBox); 
        new RevealEffect(checkBox, 1500, "POP");

        // this.content.addChild(new VSpace(0));

        const closeButton = ThemeManager.theme.createButton("done", { disableAfterClick: true });
        closeButton.clicked.add(this.onClose, this);

        this.content.addChild(closeButton);

        this.content.autoUpdate = true;
        this.content.updateLayout();
    }

    private onClose() {
        if (this.closeCallBack != null) {
            this.closeCallBack();
        }
        this.hide();
    }
}
