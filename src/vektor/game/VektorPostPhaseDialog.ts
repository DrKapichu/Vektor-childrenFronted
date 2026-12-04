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

    private pendingKeyReveals: { container: ContainerBase, delayMs: number }[] = [];
    private pendingStarAnims: StarAnimation[] = [];
    private celebrationStarted = false;
    private newStarCount = 0;
    private keyAnimationEndSec = 0;

    protected addContent() {
        this.content.align = "MIN";

        const characterFrame = new InsetFrame(175, 268);
        this.statsArea.addChildAt(characterFrame, 0);

        const statsList = new VList(Settings.defaultBuffer, "CENTER");

        let keyDelaySec = 0;
        this.pendingKeyReveals = [];
        this.pendingStarAnims = [];
        this.keyAnimationEndSec = 0;

        if (this.wonRace) {
            const medalsContainer = new ContainerBase();
            statsList.addChild(medalsContainer);

            let numUnlocks = 0;
            for (let h = 1; h <= 3; h++) {
                const background = new SimpleBitmap("circle_inset.psd");
                background.centerRegistrationPoint();
                background.scale = 0.55;

                background.x = background.width * 0.5 + (background.width + Settings.defaultBuffer) * (h - 1);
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
                        // RevealEffect uses DoLater (milliseconds): give card + character 1.5s on screen before key pops
                        keyDelaySec = 1.5 + (numUnlocks - 1) * 0.9;
                        medalContainer.visible = false;
                        this.pendingKeyReveals.push({ container: medalContainer, delayMs: Math.round(keyDelaySec * 1000) });
                        this.keyAnimationEndSec = keyDelaySec + 0.9;
                    }
                }
            }
            statsList.addChild(new VSpace(20));
        }

        // star meter
        const meterStart = Math.floor(this.startStarCount / VektorPostPhaseDialog.starMeterMaxValue) * VektorPostPhaseDialog.starMeterMaxValue;
        const meterEnd = meterStart + VektorPostPhaseDialog.starMeterMaxValue;
        this.starMeter = ThemeManager.theme.createProgressBar(275, 35, meterStart, meterEnd, this.startStarCount);
        statsList.addChild(this.starMeter);

        this.newStarCount = Math.min(Math.max(this.endStarCount - this.startStarCount + 2, 0), 9);
        if (this.starMeter) {
            for (let i = 0; i < this.newStarCount; i++) {
                StarAnimation.origin.x = RndUtils.randomRange(-80, -180);
                StarAnimation.origin.y = RndUtils.randomRange(60, 160);
                const yTarget = 5;
                const starAnim = new StarAnimation(new Point(4, yTarget), false, false);
                this.starMeter.addChild(starAnim);
                starAnim.visible = false;
                this.pendingStarAnims.push(starAnim);
            }
        }

        statsList.x = this.statsArea.width + Settings.defaultBuffer;
        statsList.y = this.statsArea.height * 0.5 - statsList.height * 0.5;
        this.statsArea.addChild(statsList);
        this.content.addChild(this.statsArea);

        // close button
        this.closeButton = new ThemeButton("done", true);
        this.closeButton.clicked.add(this.onClose, this);
        this.closeButton.enabled = false;
        this.content.addChild(this.closeButton);

        this.closeButton.x = this.content.width * 0.5 - this.closeButton.width * 0.5;
    }

    addBackground() {
        super.addBackground();

        this.character = new HeroCharacter(0.6);
        this.character.x = 91;
        this.character.y = 242;
        this.statsArea.addChildAt(this.character, 1);
    }

    override showComplete() {
        super.showComplete();
        if (this.celebrationStarted || this.isDisposed) return;
        this.celebrationStarted = true;

        if (this.wonRace && this.character) {
            this.character.playHappyAnimation();
        }

        for (const reveal of this.pendingKeyReveals) {
            new RevealEffect(reveal.container, reveal.delayMs, "POP", false, 0.9, 0.15);
        }

        const starFlightDurationSec = 0.75;
        const starStaggerSec = 0.15;
        const starStartSec = this.keyAnimationEndSec > 0 ? this.keyAnimationEndSec + 0.4 : 1.0;
        const starFillDelaySec = starStartSec + 0.35;
        const starFillDurationSec = Math.max(0.9, this.newStarCount * 0.18);

        if (this.starMeter && this.newStarCount > 0) {
            Tweener.addTween(this.starMeter, {
                delay: starFillDelaySec,
                time: starFillDurationSec,
                transition: "easeOutCubic",
                value: this.endStarCount
            });

            this.pendingStarAnims.forEach((starAnim, i) => {
                new DoLater(starAnim, () => starAnim.startAnimation(starFlightDurationSec), Math.round(1000 * (starStartSec + i * starStaggerSec)));
            });
        }

        const totalAnimEndSec = this.newStarCount > 0
            ? Math.max(
                starStartSec + (this.newStarCount - 1) * starStaggerSec + starFlightDurationSec,
                starFillDelaySec + starFillDurationSec
            ) + 0.15
            : Math.max(0.5, this.keyAnimationEndSec + 0.2);

        new DoLater(this, this.showAchievements, Math.round(totalAnimEndSec * 1000));
    }

    private showAchievements() {
        const numStarMeterClockings = Math.floor(this.endStarCount / RaceWinDialog.starMeterMaxValue) - Math.floor(this.startStarCount / RaceWinDialog.starMeterMaxValue);
        if (numStarMeterClockings > 0) {
            this.addChild(new DialogGeneric({ image: "magic_crystal_1.psd" }));
        }
        if (this.closeButton) this.closeButton.enabled = true;
    }

    private onClose() {
        if (this.closeCallBack != null) {
            this.closeCallBack();
        }
        this.hide();
    }

    dispose() {
        DoLater.removeAllObjectFunctions(this);
        for (const starAnim of this.pendingStarAnims) {
            DoLater.removeAllObjectFunctions(starAnim);
        }
        if (this.starMeter) {
            Tweener.removeTweens(this.starMeter);
        }
        super.dispose();
    }
}
