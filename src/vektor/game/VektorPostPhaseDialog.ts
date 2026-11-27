import { Point } from "pixi.js";
import { HeroCharacter } from "../characters/HeroCharacter";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { InsetFrame } from "../../lib/graphics/ui/InsetFrame";
import { VList } from "../../lib/graphics/ui/VList";
import { Tweener } from "../../lib/Tweener";
import { Settings } from "../../Settings";
import { ProgressBar } from "../../ui/ProgressBar";
import { ThemeManager } from "../../ThemeManager";
import { DialogBase } from "../../ui/DialogBase";
import { ThemeButton } from "../../ui/ThemeButton";
import { RndUtils } from "../../logiclib/utils";
import { DoLater } from "../../lib/DoLater";
import { VSpace } from "../../lib/graphics/ui/VSpace";
import { StarAnimation } from "../StarAnimation";
import { RevealEffect } from "../../ui/effects/ParticleExplosion";
import { RaceWinDialog } from "./VektorProgVisRace";
import { TriggerActionData } from "../../logiclib/nswagclient";
import { DialogGeneric } from "../../game/verbal/DialogGeneric";

export class VektorPostPhaseDialog extends DialogBase {
    private static starMeterMaxValue: number = 100;

    private statsArea: ContainerBase;
    private character?: HeroCharacter;
    private starMeter?: ProgressBar;
    private closeButton?: ThemeButton;

    constructor(private closeCallBack?: () => void, private wonRace = true, private startMedalCount = 0, private endMedalCount = 3,
        private startStarCount = 0, private endStarCount = 0, delay = 0)
    {
        super(delay);
        this.statsArea = new ContainerBase();
    }

    public preload() {
        this.assetsToLoad.push("ui/magicalUIAssets.json");
        this.assetsToLoad = this.assetsToLoad.concat(HeroCharacter.assets);
        super.preload();
    }

    protected addContent() {
        this.content.align = "MIN";
        // var maxWidth = Math.min(Settings.appWidth*0.7, 600);

        const characterFrame = new InsetFrame(175, 268);
        this.statsArea.addChildAt(characterFrame, 0);

        const statsList = new VList(Settings.defaultBuffer, "CENTER");

        let keyDelay = 0;
        if (this.wonRace) {
            const medalsContainer = new ContainerBase();
            statsList.addChild(medalsContainer);

            let numUnlocks = 0;
            for (let h = 1; h <= 3; h++) {
                const background = new SimpleBitmap("circle_inset.psd");
                background.centerRegistrationPoint();
                background.scale = 0.55;

                background.x = background.width * 0.5 + (background.width + Settings.defaultBuffer) * (h-1);
                background.y = background.height * 0.5;
                medalsContainer.addChild(background);

                if (h <= this.endMedalCount) {
                    const medalContainer = new ContainerBase();
                    const key = new SimpleBitmap(`magic_key_${h}.psd`);
                    key.centerRegistrationPoint();
                    key.scale = 0.56;
                    medalContainer.addChild(key);

                    medalContainer.x = background.x;
                    medalContainer.y = background.y;
                    medalsContainer.addChild(medalContainer);

                    if (h > this.startMedalCount) {
                        numUnlocks++;
                        keyDelay = 0.3 + numUnlocks * 0.6;
                        new RevealEffect(medalContainer, keyDelay, "POP");
                        // setTimeout(() => SoundManager.instance.playEffect("medal_1"), keyDelay)
                    }
                }
            }
            statsList.addChild(new VSpace(20));
        }

        // star meter
        //statsList.addChild(new MathAdvText("#magic_collected_crystals", Styles.font_ui_texts));
        const meterStart = Math.floor(this.startStarCount / VektorPostPhaseDialog.starMeterMaxValue) * VektorPostPhaseDialog.starMeterMaxValue;
        const meterEnd = meterStart + VektorPostPhaseDialog.starMeterMaxValue;
        this.starMeter = ThemeManager.theme.createProgressBar(275, 35, meterStart, meterEnd, this.startStarCount);
        statsList.addChild(this.starMeter);
        const starMeterDelay = keyDelay + 0.3;

        const newStarCount = Math.min(this.endStarCount - this.startStarCount + 2, 9);
        // TODO: if fill up to 100%, start over and show crystal dialog
        const starAnimDuration = newStarCount * 0.15;
        Tweener.addTween(this.starMeter, {delay: 0.5 + starMeterDelay, time: starAnimDuration, value: this.endStarCount, onComplete: () => { }}, {});
        
        if (this.starMeter) {
            for (let i = 0; i < newStarCount; i++) {
                StarAnimation.origin.x = RndUtils.randomRange(-80, -180);
                StarAnimation.origin.y = RndUtils.randomRange(60, 160);
                //const barPercentage = Math.min(1, this.starMeter.value / this.starMeter.max);
                const yTarget = 5; //this.starMeter.barHeight * 0.5;
                const starAnim = new StarAnimation(new Point(4, yTarget), false, false);
                this.starMeter.addChild(starAnim);
                starAnim.visible = false;
                new DoLater(starAnim, starAnim.startAnimation, 1000 * (starMeterDelay + i * 0.1));
            }
        }

        statsList.x = this.statsArea.width + Settings.defaultBuffer;
        statsList.y = this.statsArea.height*0.5 - statsList.height*0.5;
        this.statsArea.addChild(statsList);
        this.content.addChild(this.statsArea);

        // close button
        this.closeButton = new ThemeButton("done", true);
        this.closeButton.clicked.add(this.onClose, this);
        this.closeButton.enabled = false;
        this.content.addChild(this.closeButton);

        this.closeButton.x = this.content.width * 0.5 - this.closeButton.width * 0.5;

        new DoLater(this, this.showAchievements, 1000 * (starMeterDelay + starAnimDuration + 0.1));
    }

    addBackground() {
        super.addBackground();

        this.character = new HeroCharacter(0.6);
        this.character.x = 91;
        this.character.y = 242;
        this.statsArea.addChildAt(this.character, 1);

        if (this.wonRace){
            this.character.playHappyAnimation();
        }
        // TODO: new ButtonOrnaments(this.closeButton);
    }

    private showAchievements() {
        // var list = TriggerManager.instance.checkTriggers(TriggerTimeType.POST_RACE, "ALL");
        // if (this.wonRace) {
        //     list.concat(TriggerManager.instance.checkTriggers(TriggerTimeType.POST_RACE_SUCCESS, "ALL"));
        // } else {
        //     list.concat(TriggerManager.instance.checkTriggers(TriggerTimeType.POST_RACE_FAIL, "ALL"));
        // }
        const list: TriggerActionData[] = [];

        const numStarMeterClockings = Math.floor(this.endStarCount / RaceWinDialog.starMeterMaxValue) - Math.floor(this.startStarCount / RaceWinDialog.starMeterMaxValue);
        if (numStarMeterClockings > 0) {
            this.addChild(new DialogGeneric({ image: "magic_crystal_1.psd" }));
            //list.splice(0, 0, <TriggerActionData>{ id: "big_crystal", type: "AchievementTriggerAction", properties: { gfx: "magic_crystal_1.psd" } }); //
        }
        // TriggerManager.instance.activateList(list, () => {
        // //TriggerManager.instance.checkTriggersAndActivate(TriggerTimeType.POST_RACE, "ALL", ()=>{
        // //     new RevealEffect(this.closeButton, 0.0, "POP");
        //     this.closeButton.enabled=true;
        // });
        if (this.closeButton) this.closeButton.enabled = true;
    }

    private onClose() {
        if (this.closeCallBack != null) {
            this.closeCallBack();
        }
        this.hide();
    }


    dispose() {
        // this.character=null;
        // this.closeCallBack=null;
        super.dispose();
    }
}
