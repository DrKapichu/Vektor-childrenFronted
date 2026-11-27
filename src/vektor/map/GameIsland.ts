import { Point, Rectangle, TextStyle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { HList } from "../../lib/graphics/ui/HList";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { DoLater } from "../../lib/DoLater";
import { Tweener } from "../../lib/Tweener";
import { RndUtils } from "../../logiclib/utils";
import { IPhaseDefinition } from "../../logiclib/nswagclient";
import { App } from "../../App";
import { PlanetInfo } from "../../ui/GameMenuBase";

export class GameIsland extends ContainerBase {
    private bitmap: SimpleBitmap;
    private mapLabel?: MapGameLabel;
    private clouds?: IslandClouds;

    public set scaleForParallax(value: number) {
        this.bitmap.scale = value;
        if (this.clouds) {
            this.clouds.scale = value;
        }
    }

    constructor(private clickCallback: (d: IPhaseDefinition) => void, private size: number, public info: PlanetInfo, isFakeUnlocked = false, showLabel = true) {
        super();
        // console.log("island info", info);

        this.bitmap = new SimpleBitmap(`island_${info.nextGame?.progVisualizerData?.planet || "forestGreen1"}.psd`);

        this.bitmap.pivot = new Point(this.bitmap.width * 0.5, this.bitmap.height * 0.5);
        this.bitmap.scale = 0.8;
        this.addChild(this.bitmap);

        const labelY = this.bitmap.height * 0.25 + 10;;
        // console.log("showLabel", showLabel, info.nextGame);
        if (showLabel && info.nextGame.title) {
            this.mapLabel = new MapGameLabel(info.nextGame.title);
            this.mapLabel.position.x = 0;
            this.mapLabel.position.y = labelY; //this.planet.height * 0.25 + 10;
            this.addChild(this.mapLabel);
        }

        this.clickable = false;

        if (this.info.wasJustUnlocked || !this.info.isUnlocked) {
            this.clouds = new IslandClouds();
            this.clouds.position = new Point(-30, -50);
            this.addChild(this.clouds);
        }

        if (this.info.isUnlocked || isFakeUnlocked) {
            if (this.info.isCompleted) {
                if (this.mapLabel) this.mapLabel.visible = false;
            } else {
                if (isFakeUnlocked) {
                    if (this.mapLabel) this.mapLabel.visible = false;
                } else {
                    const medals = new HList(4);
                    for (let i = 0; i < 3; i++) {
                        const isUnlocked = (this.info.numMedals || 0) > i;
                        const medal: SimpleBitmap = new SimpleBitmap(`magic_key_${(isUnlocked ? i + 1 : 0)}.psd`);
                        medal.scale.x = medal.scale.y = 0.25;
                        if (isUnlocked == false) {
                            medal.alpha = 0.3;
                        }
                        medals.addChild(medal);
                    }
                    medals.updateLayout();
                    medals.x = -medals.width * 0.5;
                    medals.y = labelY + (this.mapLabel ? this.mapLabel.height + 0 : 0);
                    this.addChild(medals);

                    this.clickable = true;
                }
            }
        }
    }

    public static yDistanceFactor = 1.25;
    public static normalSizeDistance = 1000;
    public static rotationFactor = 0.00035;
    public static rotHeightFactor = -20;
    private scrollScale = 1;
    private startX = 0;
    private startY = 0;
    private middleOfScreenX: number = 0;

    public setStartPosition(x: number, y: number) {
        this.startX = x;
        this.startY = y + 40;
        const distance = 1500 - this.startY * GameIsland.yDistanceFactor;
        this.scrollScale = 0.8 * GameIsland.normalSizeDistance / distance;

        this.middleOfScreenX = App.instance.rendererManager.stageWidth * 0.5;

        this.bitmap.scale.x = this.scrollScale;
        this.bitmap.scale.y = (this.scrollScale + 0.1) * this.scrollScale;
        this.bitmap.alpha = this.scrollScale * this.scrollScale;

        if (this.clouds) {
            this.clouds.scale = this.scrollScale * 1.6;
        }

        this.updatePosition();
    }

    private scrollPosX = 0;
    public setScrollPosX(value: number) {
        this.scrollPosX = value;
        this.updatePosition();
    }

    public updatePosition() {
        this.x = this.startX + this.scrollPosX * this.scrollScale;
        const xpos = this.x - this.middleOfScreenX; //(this.startX) + this.scrollPosX * this.scrollScale;

        // TODO: fragile formula
        const rr = Math.PI * 0.5 + Math.abs(xpos) / this.middleOfScreenX * Math.PI * 0.5;
        const rotationFactor = Math.sin(rr);
        this.y = this.startY + rotationFactor * GameIsland.rotHeightFactor;

        this.bitmap.rotation = xpos * GameIsland.rotationFactor;

        if (this.clouds) {
            this.clouds.rotation = this.bitmap.rotation;
            if (this.clouds) {
                this.clouds.x = this.bitmap.rotation * 15;
            }
        }
    }

    public unlock() {
        if (this.isDisposed) {
            return;
        }
        if (this.clouds) {
            this.clouds.disperse();
        }
        if (this.mapLabel) {
            this.mapLabel.visible = true;
            this.mapLabel.alpha = 1;
        }
        //this.addChild(new StarExplosion(0));
        //this.info.isUnlocked = true;
        this.clickable = true;
    }

    private _clickable = false;
    private set clickable(value: boolean) { 
        this._clickable = value;
        this.interactive = value;
        this.interactiveChildren = value;
        if (value) {
            // this.on("pointer")
            this.on("touchend", () => this.onClick());
            this.on("click", () => this.onClick())
        }
     }
    private get clickable() { return this._clickable; }

    emulateClick() {
        this.onClick();
    }
    private onClick() {
        if (this.clickable) {
            this.clickCallback(this.info.nextGame);
        }
    }

    public dispose() {
        this.clickable = false;
        if (this.clouds) {
            this.clouds.dispose();
        }
        // this.clouds = null;
        // this.clickCallback = null;
        // this.planet = null;
        // this.info = null;
        super.dispose();
    }
}

class MapGameLabel extends ContainerBase {
    private text: SimpleText;
    private background: Sprite9;

    constructor(name: string = "test") {
        super();

        this.text = new SimpleText(name, new TextStyle({fontFamily: "Oswald Light", fontSize: "16px", fill:"black"}), false);
        this.text.position.x = -0.25 * this.text.getLocalBounds().width;
        this.text.position.y = 7;
        this.addChild(this.text);

        const bufferX = 78;
        this.background = new Sprite9(
            "magic_map_name_bg.psd",
            new Point(Math.max(this.text.width, 70) * 2 + bufferX * 2, 100),
            new Rectangle(90, 20, 124, 37)
        )
        this.background.scale.x = this.background.scale.y = 0.5;
        this.background.position.x = -this.background.width * 0.5;
        this.addChildAt(this.background, 0);
    }

    public dispose() {
        // this.background = null;
        // this.text = null;
    }
}

class IslandClouds extends ContainerBase {
    constructor() {
        super();
        for (let i = 0; i < 4; i++) {
            const sp = new IslandCloud(0.7);
            sp.x = 0.3 * 75 * (i % 2) * 2 - 1; //((i % 2) == 0 ? -1 : 1);
            sp.y = 0.3 * 40 * (Math.floor(i / 2) == 0 ? -1 : 1);
            this.addChild(sp);
        }
    }
    private hasDispersed = false;

    disperse() {
        if (this.hasDispersed) { return; }
        this.hasDispersed = true;
        const disperseTime = 1.5;
        new DoLater(this, this.dispose, disperseTime + 0.1);
        this.children.forEach(_ => {
            try { //TODO: shouldn't be necessary, but it's a late fix
                (<IslandCloud>_).update(0); //If disperse() is called before a frame has gone by, clouds are in default positions/scale
                (<IslandCloud>_).stopAnimation();
            } catch (err) { }
            Tweener.addTween(_, { time: disperseTime + 0.1, alpha: 0 });
            Tweener.addTween(_, { time: disperseTime, y: _.y - RndUtils.randomRange(20, 50) });
        });
    }
    dispose() {
        DoLater.clearCallsToFunction(this, this.dispose);
        this.children.forEach(_ => Tweener.removeTweens(_));
        super.dispose();
    }
}

class VariationFunction {
    constructor(private func: (x: number) => number, public functionPhase: number, public functionTimeFactor: number = 1, public globalScale: number = 1, public functionScale: number = 1, public baseValue: number = 1) {
    }
    getValue(x: number) {
        return this.globalScale * (this.baseValue + this.functionScale * this.func(this.functionTimeFactor * x + this.functionPhase));
    }
}

class IslandCloud extends ContainerBase {
    constructor(scaleFactor: number = 1) {
        super();
        const sp = new SimpleBitmap(RndUtils.randomItem(["cloud01.psd", "cloud02.psd", "cloud03.psd"]));
        sp.pivot = { x: sp.getLocalBounds().width / 2, y: sp.getLocalBounds().height / 2};
        sp.alpha = RndUtils.randomRange(0.75, 0.9, true);
        this.addChild(sp);
        this.fScale = new VariationFunction(x => scaleFactor * Math.sin(Math.PI * 2 * x), RndUtils.randomRange(0, 1, true), RndUtils.randomRange(0.1, 0.2, true), RndUtils.randomRange(0.8, 1.3, true), RndUtils.randomRange(0.05, 0.12, true));
        this.fX = new VariationFunction(x => scaleFactor * Math.sin(Math.PI * 2 * x), RndUtils.randomRange(0, 1, true), RndUtils.randomRange(0.01, 0.1, true), RndUtils.randomRange(10, 30, true), 1, 0);
        this.fY = new VariationFunction(x => scaleFactor * Math.sin(Math.PI * 2 * x), RndUtils.randomRange(0, 1, true), RndUtils.randomRange(0.01, 0.1, true), RndUtils.randomRange(6, 15, true), 1, 0);
        // App.instance.updateManager.updated.add(this.update, this);
    }

    private fScale: VariationFunction;
    private fX: VariationFunction;
    private fY: VariationFunction;
    private lastUpdate: number = 0;
    private totalElapsed: number = 0;
    private active = true;
    update(delta: number) {
        if (!this.active) return;
        if (this.lastUpdate) {
            const diff = Math.max(10, Math.min(200, Date.now() - this.lastUpdate));
            this.totalElapsed += diff / 1000;
            this.scale = this.fScale.getValue(this.totalElapsed);
            this.x = this.fX.getValue(this.totalElapsed);
            this.y = this.fY.getValue(this.totalElapsed);
        }
        this.lastUpdate = Date.now();
    }
    stopAnimation() {
        this.active = false;
        // App.instance.updateManager.updated.remove(this.update, this);
    }
    dispose() {
        this.stopAnimation();
        super.dispose();
    }
}
