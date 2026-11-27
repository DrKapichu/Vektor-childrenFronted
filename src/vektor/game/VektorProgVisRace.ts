import { Point, shapeBuilders } from "pixi.js";
import { EndCriteraBars, ProgVisualizerBase } from "../../game/ProgVisualizerBase";
import { DoLater } from "../../lib/DoLater";
import { Tweener } from "../../lib/Tweener";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { ArrayUtils, RndUtils } from "../../logiclib/utils";
import { CountDown } from "../../ui/CountDown";
import { DialogBase } from "../../ui/DialogBase";
import { InsetFrame } from "../../lib/graphics/ui/InsetFrame";
import { ThemeButton } from "../../ui/ThemeButton";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { App } from "../../App";
import { AssetDef } from "../../lib/AssetLoader";
import { CriteriaValues, CriterionInfo } from "../../logiclib/nswagclient";

export class VektorProgVisRace extends ProgVisualizerBase {
    private player?: RaceCharacter;
    private opponent?: RaceCharacter;

    private speed: number = 0;

    private challengePlayerStartX = 70;
    private challengeOpponentStartX = this.challengePlayerStartX + 60;
    private challengeGoalX = App.instance.rendererManager.stageWidth - 50;

    private opponentPosition = -0.55;
    private opponentGoalPosition = -0.55;
    private playerPosition = -0.55;
    private playerGoalPosition = -0.55;

    private useExponential = true;
    private opponentGoalScreenPosition = 0.7;

    // private wasLastCorrect: boolean = true;
    private isPlayerControlled: boolean = true;

    private isChallenge = false;

    constructor() {
        super();
    }

    get assets(): AssetDef[] { return [ "snailrace/snailrace.json" ]; }
    
    onStartCountDown() {
        return new Promise<void>((res, rej) => {
            const countDownFrom = 4;
            const countDown = new CountDown(countDownFrom, () => {
                res();
            });
            countDown.position.x = App.instance.rendererManager.stageWidth * 0.5;
            countDown.position.y = App.instance.rendererManager.stageHeight * 0.2;
            this.addChild(countDown);
        });
    }

    private meters?: EndCriteraBars;

    init(endCriteriaData?: {[key: string]: CriterionInfo}) {
        this.endCriteriaData = endCriteriaData;
        // if (this.endCriteriaData?.end?.type == "TIME") { }

        this.createScene();
        this.setupProblemRect();
        this.setupProgressIndicator();

        if (this.endCriteriaData) {
            this.meters = new EndCriteraBars(this.endCriteriaData, keyFullfilled => console.log("time up", keyFullfilled));
            this.meters.position = { x: 100, y: 10};
            // this.addChild(this.meters);
        }

        if (this.isDisposed === false) {
            this.lastUpdateTime = Date.now();
        }
    }

    private createScene() {
        const background = new SimpleBitmap("snail_background01.png");
        background.width = App.instance.rendererManager.stageWidth;
        background.height = App.instance.rendererManager.stageHeight;
        this.addChild(background);

        const startline = new SimpleBitmap("snail_startline01.png");
        startline.scale = 0.5;
        startline.x = 100;
        startline.y = 200;
        this.addChild(startline);

        this.opponent = new RaceCharacter(false);
        this.opponent.position.x = -300;
        this.opponent.position.y = 220;
        this.addChild(this.opponent);

        this.player = new RaceCharacter(true);
        this.player.position.x = -300;
        this.player.position.y = 290;
        this.addChild(this.player);
    }

    private resetPlayer() {
        this.isPlayerControlled = true;
        if (this.player) this.player.rotation = 0;
        if (this.opponent) this.opponent.rotation = 0;
    }

    private lastUpdateTime: number = 0;

    private get endCriteria() { 
        const tmp = this._progress.criteria || { };
        return { end: tmp.end?.percentage || 0, target: tmp.target?.percentage || 0 };
    }

    update() {
        if (!this.player || !this.opponent) return;
        let endPercentage = this.endCriteria.end;
        if (this._progress?.criteria?.end?.type == "TIME") {
            if (this.meters) {
                endPercentage = this.meters.getTimerFraction("end") || endPercentage;
            }
        }
        const targetPercentage = this.endCriteria.target;
        const updateTime = Date.now();
        const timeDelta = Math.min(updateTime - this.lastUpdateTime, 1000 / 10);
        const adjustedSpeed = this.speed * (timeDelta / (1000 / 40));
        this.lastUpdateTime = updateTime;

        if (this.isPlayerControlled) {
            if (this.isChallenge) {
                this.opponentGoalPosition = endPercentage;
                this.playerGoalPosition = this.useExponential ? this.easeGoal(targetPercentage * 0.8, 0, 1, 1) : targetPercentage;
                if (this.playerGoalPosition > this.opponentGoalPosition) {
                    this.opponentGoalPosition += (this.playerGoalPosition - this.opponentGoalPosition) * 0.5;
                }
            } else {
                this.playerGoalPosition = targetPercentage;
            }

            const accelerationFactor = 0.05; // used to define how fast players move to new goal position
            const visibleOpponentGoalRatio = this.opponentGoalScreenPosition;
            this.opponentPosition = this.opponentGoalPosition * accelerationFactor + this.opponentPosition * (1 - accelerationFactor); // update player positions
            this.opponent.position.x = this.challengeOpponentStartX + (this.challengeGoalX - this.challengeOpponentStartX) * visibleOpponentGoalRatio * this.opponentPosition;

            this.playerPosition = this.playerGoalPosition * accelerationFactor + this.playerPosition * (1 - accelerationFactor);
            this.player.position.x = this.challengePlayerStartX + (this.challengeGoalX - this.challengePlayerStartX) * this.playerPosition;
        }

        this.opponent.update(adjustedSpeed);
        this.player.update(adjustedSpeed);
    }

    private easeGoal(t: number, b: number, c: number, d: number) {
        return c * ((t = t / d - 1) * t * t + 1) + b; // out cubic
    }

    async beforeShowProblem(showSameAgain?: boolean) {
        await super.beforeShowProblem(showSameAgain);
        this.timerPaused = false;
    }
    async postResponse(wasCorrect: boolean, finished: boolean) {
        this.timerPaused = true;
        await super.postResponse(wasCorrect, finished);
        if (wasCorrect) await this.onCorrectAnswer();
        else await this.onWrongAnswer();
        //console.log("adas", this.progress.criteria);
    }

    updateProgressIndicator() {
        super.updateProgressIndicator();
        if (this.meters) this.meters.criteria = this.progress.criteria;
        // console.log("xxx", this.progress.criteria);
    }

    async onCorrectAnswer() {
        if (!this.player) return;
        // this.wasLastCorrect = true;

        //Tweener.addTween(this, {time: 0.6, speed: -8}); // speed up
        if (this.isChallenge) {
            this.playerGoalPosition = this.endCriteria.target;
            this.player.onSpeedBoost(3);
        } else {
            if (this.endCriteria.target >= 1) { // go out of screen when phase is complete
                this.isPlayerControlled = false;
                Tweener.addTween(this.player.position, {
                    time: 2.48,
                    x: App.instance.rendererManager.stageWidth + this.player.getBounds().width
                });

                this.playerGoalPosition = 1;
                this.player.onSpeedBoost(4);
                this.player.addSound();

                await DoLater.delay(2500);
            } else {
                this.playerGoalPosition = this.endCriteria.target;
                this.player.onSpeedBoost(3);
            }
        }

        this.player.addSound();
    }

    async onWrongAnswer() {
        // this.wasLastCorrect = false;
        if (this.isChallenge) {
            if (this.opponent) this.opponent.onSpeedBoost(3);
        } else {
            if (this.isGuide == false && this.opponent) {
                this.opponentGoalPosition = this.endCriteria.end;
                this.opponent.onSpeedBoost(3);
            }
            //this.playerGoalPosition = completePercentage;
        }
        this.speed = 0;
    }

    // async onPrepareModel() {
    //     Tweener.addTween(this, { time: 0.5, speed: 0 });
    //     this.playerPosition = -0.55;
    //     this.playerGoalPosition = -0.55;
    //     if (this.player) this.player.position.x = -this.player.getBounds().width;
    //     this.opponentPosition = -0.55;
    //     this.opponentGoalPosition = -0.55;
    //     if (this.opponent) this.opponent.position.x = -this.opponent.getBounds().width;
    //     this.isPlayerControlled = false;
    //     this.speed = 0;
    // }

    private isGuide = false;
    async prepare(type: "TEST" | "GUIDE" | "MODEL") {
        this.isGuide = false;
        if (type == "TEST") {
            await this.prepareChallenge();
        } else if (type == "GUIDE") {
            this.isGuide = true;
            await this.prepareGuide();
        }
    }

    private async prepareGuide() {
        this.resetPlayer();

        this.playerPosition = -0.3;
        this.playerGoalPosition = 0;

        this.opponentPosition = -0.55;
        this.opponentGoalPosition = -0.55;

        this.speed = -7;
        Tweener.addTween(this, {delay: 1, time: 1.5, speed: 0});

        await DoLater.delay(1000);
    }

    private async prepareChallenge() {
        this.resetPlayer();

        this.playerPosition = -0.3;
        this.playerGoalPosition = 0;
        this.opponentPosition = -0.3;
        this.opponentGoalPosition = 0;

        this.speed = -7;
        Tweener.addTween(this, { delay: 1.5, time: 2.2, speed: 0 });
        this.isChallenge = true;

        await this.onStartCountDown();
    }

    async startChallenge() {
        this.isPlayerControlled = true;
        //this.isChallenge = true;
        this.timerPaused = false;
    }

    private set timerPaused(value: boolean) {
        if (!this.meters) return;
        if (value) this.meters.stop();
        else this.meters.start();
    }

    async stopChallenge() {
        this.timerPaused = true;

        this.isChallenge = false;
        this.isPlayerControlled = false;
        await this.showWinDialog();
    }

    showWinDialog(): Promise<void> {
        return new Promise<void>((res, rej) => {
            const wonDialog = new RaceWinDialog(() => { res(); }, 0);
            App.instance.stage.addChild(wonDialog);
        });
    }

    getStarTargetPos(): Point {
        if (!this.player) return new Point(0, 0);
        return new Point(this.player.position.x, this.player.position.y); //TODO: implement tracking logic to star animation
    }
}

export class RaceCharacter extends ContainerBase {
    // public vehicleName: string = "";
    private vehicle: ContainerBase;
    private trail?: Trail;

    private _heightOverGround = 40;
    private get heightOverGround() {
        return this._heightOverGround;
    }
    private set heightOverGround(value: number) {
        this._heightOverGround = value;
        this.vehicle.position.y = -this.heightOverGround;
    }

    // public floatRotationFactor = 1;
    // public preferedSpeedFactor = 1;

    constructor(isPlayer: boolean = true) {
        super();

        const vehicleBmp = new SimpleBitmap(`snail0${isPlayer ? 1 : 2}.png`);
        vehicleBmp.centerRegistrationPoint();
        vehicleBmp.scale = 0.5;
        this.vehicle = new ContainerBase();
        this.vehicle.addChild(vehicleBmp);

        this.addChild(this.vehicle);
        this.heightOverGround = 50;
        this.addTrails();
    }

    addTrails() {
        if (this.trail != null) return;
        this.trail = new Trail("cloud01.png");
        this.addChildAt(this.trail, 0);
    }

    showHearts(noOfHearts = 5) {
        ArrayUtils.range(1, noOfHearts) // [0, 1, 2]
            .forEach(index => {
            new DoLater(this, () => {
                const heart = new SimpleBitmap("snail_heart01.png");
                heart.x = 30;
                heart.y = -50;
                this.addChild(heart);
            }, index * 0.35);
        });
    }

    addSound() {
        // was always quite annoying
        // TODO: SoundManager.instance.playEffect("player_move_"+this.vehicleName.toLowerCase()+"_"+[Misc.randomRange(1,2)]);
    }

    private _starPosition = new Point(0, 0);
    getAvatarPos() {
        this._starPosition.x = this.vehicle.position.x;
        this._starPosition.y = this.vehicle.position.y;
        return this._starPosition;
    }

    onSpeedBoost(no = 3) {
        if (this.trail) {
            if (no > 0) {
                this.addParticle();
            }
            let delay = 0;
            for (let i = 1; i < no; i++) {
                delay += RndUtils.randomRange(10,30)*0.01;
                new DoLater(this, this.addParticle, delay);
            }
            Tweener.addTween(this.scale, {time:0.7, x: 1.05});
            Tweener.addTween(this.scale, {time:0.7, y: 0.95});
            new DoLater(this, () => {
                Tweener.addTween(this.scale, {time:0.7, x: 1});
                Tweener.addTween(this.scale, {time:0.7, y: 1});
            }, 0.7);
        }
    }

    addParticle() {
        if (!this.trail) return;
        this.trail.addParticle(this.vehicle.position.x, this.vehicle.position.y+20);
    }

    dispose() {
        super.dispose();
        DoLater.removeAllObjectFunctions(this);
    }
}

export class Trail extends ContainerBase {
    private particles: SimpleBitmap[] = [];
    private particleIndex = -1;

    constructor(imageName = "cloud01") {
        super();

        for (let i = 0; i < 10; i++) {
            const cloud = new SimpleBitmap(imageName);
            cloud.centerRegistrationPoint();
            cloud.alpha = 0;
            this.addChild(cloud);
            this.particles.push(cloud);
        }
    }

    addParticle(x: number, y: number, duration: number = 1.5, speedX: number = -300, speedY: number = 0, startScale: number = 0.3, endScale: number = 1.6) {
        this.particleIndex++;
        if (this.particleIndex > this.particles.length - 1) {
            this.particleIndex = 0;
        }

        const particle = this.particles[this.particleIndex];
        particle.position.x = x;
        particle.position.y = y;
        particle.rotation = RndUtils.randomRange(0,360);
        particle.scale = startScale;
        particle.alpha = 1;
        Tweener.addTween(particle.position, { time: duration, x: particle.position.x + speedX, y: particle.position.y + speedY, transition: "easeOutQuad" });
        Tweener.addTween(particle.position, { time: duration, scaleX: endScale, scaleY:endScale, transition: "easeOutQuad" });
        Tweener.addTween(particle, { time: duration, alpha: 0, rotation: particle.rotation + 50, transition: "easeOutQuad" });
    }
}

export class RaceWinDialog extends DialogBase {
    public static starMeterMaxValue: number = 100;

    private character?: RaceCharacter;
    private closeButton?: BitmapButton;

    constructor(private closeCallBack?: Function, delay = 0) {
        super(delay);

        this.closeCallBack = closeCallBack;
    }

    preload() {
        this.assetsToLoad.push("magical/ui/magicalUIAssets.json");
        this.assetsToLoad.push("snailrace/snailrace.json");
        super.preload();
    }

    addContent() {
        this.content.align = "CENTER";
        // var maxWidth = Math.min(Settings.appWidth*0.7, 600);
        this.content.gap = -20;

        const characterFrame = new InsetFrame(250, 180);

        this.character = new RaceCharacter(true);
        this.character.x = 125;
        this.character.y = 160;
        this.character.scale = 1.5;
        this.character.showHearts(5);
        characterFrame.addChild(this.character);

        this.content.addChild(characterFrame);

        // close button
        this.closeButton = new ThemeButton("done", true);
        this.closeButton.clicked.addOnce(this.onClose, this);
        this.content.addChild(this.closeButton);

        this.closeButton.x = this.content.width * 0.5 - this.closeButton.width * 0.5;
    }

    private onClose() {
        if (this.closeCallBack != null) {
            this.closeCallBack(this);
        }
        this.hide();
    }
}
