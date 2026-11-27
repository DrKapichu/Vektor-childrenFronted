import { Graphics } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { VSpace } from "../lib/graphics/ui/VSpace";
import { Tweener } from "../lib/Tweener";
import { DialogBase } from "../ui/DialogBase";
import { ProgressBar } from "../ui/ProgressBar";
import { ThemeButton } from "../ui/ThemeButton";
import { Settings } from "../Settings";
import { ThemeManager } from "../ThemeManager";
import { ThemeText } from "../ui/ThemeText";
import { StarExplosion } from "../ui/effects/ParticleExplosion";

export class InterStimuliLevelMeter extends ContainerBase {
    private sideBuffer = 2;
    private recordMarker: Graphics;
    private starExplosion?: StarExplosion;
    private progressBar: ProgressBar;

    constructor(barWidth: number, barHeight: number, minLevel: number, previousLevel: number, private newLevel: number, previousRecordLevel: number, wasNewRecord: boolean) {
        super();

        this.progressBar = ThemeManager.theme.createProgressBar(barWidth, barHeight, minLevel,
            Math.ceil(Math.max(previousRecordLevel + 1, newLevel, 5)),
            previousLevel < newLevel ? previousLevel : newLevel);
        this.addChild(this.progressBar);

        const maxLevel = Math.ceil(Math.max(previousRecordLevel+1, newLevel, 5));
        const delay = 0.7;
        const duration = 0.7;
        Tweener.addTween(this.progressBar, { delay: delay, time: duration, value: newLevel});

        const markersContainer = new ContainerBase();
        for (let i = minLevel; i < maxLevel + 1; i++) {
            const positionX = this.getXposForValue(i);

            const text = new ThemeText(`${i}`, {fontFamily: "Oswald Light", fontSize: "20px", fill: "black"});
            text.position = {
                x: positionX - text.getLocalBounds().left - text.getLocalBounds().width * 0.5,
                y: barHeight };
            markersContainer.addChild(text);

            const line = new Graphics();
            let lineOffset = 0;
            if (i == minLevel || i == maxLevel) {
                lineOffset = 6;
            }
            const lineHeight = barHeight + 9;
            line.fill({ color: 0x000000, alpha: 0.3 });
            line.rect(positionX - 1, this.sideBuffer + lineOffset, 2, lineHeight - lineOffset);
            line.fill();
            markersContainer.addChild(line);
        }
        this.addChildAt(markersContainer, 1);

        // record
        this.recordMarker = new Graphics();
        this.recordMarker.fill({ color: 0xff0000, alpha: 1 });
        const recordPositionX = this.getXposForValue(previousRecordLevel);
        this.recordMarker.x = recordPositionX;
        this.recordMarker.rect(-1, this.sideBuffer, 2, barHeight - this.sideBuffer*2);
        this.recordMarker.fill();
        this.addChild(this.recordMarker);

        if (wasNewRecord) {
            const newRecordX = this.getXposForValue(previousLevel);
            // console.log("newRecordX", newRecordX);
            Tweener.addTween(this.recordMarker, {delay: delay, time: duration, x: newRecordX}); // record animation

            this.starExplosion = new StarExplosion(delay + duration); // star explosion animation
            this.starExplosion.x = newRecordX;
            this.starExplosion.y = barHeight * 0.5;
            this.addChild(this.starExplosion);
        }

        this.updateBar();
    }

    private currentLevelMarker?: Graphics
    private lastLevel = -1;
    protected updateBar() {
        // this.progressBar.updateBar();
        let level = this.newLevel; // this.lastLevel
        if (Math.floor(this.progressBar.value) != level) {
            setTimeout(() => {
                // this.lastLevel = Math.floor(this.progressBar.value);
                level = Math.floor(level);

                if (!this.currentLevelMarker) {
                    this.currentLevelMarker = new Graphics();
                    this.currentLevelMarker.fill({ color: 0x000000, alpha: 0.2 });
                    this.currentLevelMarker.circle(0, 0, 20);
                    this.currentLevelMarker.fill();
                    this.addChildAt(this.currentLevelMarker, 1);
                }
                this.currentLevelMarker.x = this.getXposForValue(level);
                this.currentLevelMarker.y = this.progressBar.height + Settings.defaultBuffer * 2 + 11;
            }, 0);
        }
    }

    private getXposForValue(level:number) {
        return this.sideBuffer + (this.progressBar.width - this.sideBuffer * 2) * (level / (this.progressBar.max - this.progressBar.min));
    }

    public dispose() {
        super.dispose();
        if (this.starExplosion){
            this.starExplosion.dispose();
        }
    }
}

export class InterStimuliDialog extends DialogBase {
    public closeButton?: BitmapButton;

    constructor(private previousLevel: number, private newLevel: number, private previousRecordLevel: number,
        private wasNewRecord: boolean, private closeCallback?: () => void)
    {
        super(0.2);
    }

    protected addContent() {
        this.content.align = "CENTER";
        this.content.autoUpdate = false;
        // const maxWidth = Math.min(Settings.appWidth * 0.7, 600);

        this.content.addChild(new VSpace(10));

        // level meter
        // console.log("InterStimuliLevelMeter", this.previousLevel, this.newLevel, this.previousRecordLevel);
        const meter = new InterStimuliLevelMeter(350, 35, 0, this.previousLevel, this.newLevel, this.previousRecordLevel, this.wasNewRecord);
        this.content.addChild(meter);

        this.content.addChild(new VSpace(10));

        this.closeButton = new ThemeButton("next", true);
        this.closeButton.label = "next";
        this.closeButton.clicked.add(this.onClose, this);
        this.content.addChild(this.closeButton);

        this.content.autoUpdate = true;
        this.content.updateLayout();
    }

    public onClose() {
        this.closeCallback && this.closeCallback();
        this.hide();
    }

    public dispose() {
        // this.closeButton = null;
        // this.closeCallback = null;
        super.dispose();
    }
}
