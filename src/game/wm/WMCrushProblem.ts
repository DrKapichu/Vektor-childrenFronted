import { Graphics } from "pixi.js";
import { AssetDef, AssetLoader } from "../../lib/AssetLoader";
import { DoLater } from "../../lib/DoLater";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ArrayUtils, MapUtils, RndUtils } from "../../logiclib/utils";
import { RectangleUtils } from "../../utilsPixi";
import { WMButton } from "./WMButton";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";
import { WMProblem } from "./WMProblem";
import { AddItemArgs } from "../../logiclib/controllers/wmController";
import { Phase } from "../../logiclib/controllers/gameController";

export class WMCrushProblem extends WMProblem {
    public assetsToLoad: AssetDef[] = ["items/items.json"];
    
    private static assetNames = ["Apple", "Banana", "Orange", "Strawberry", "Tomato"];

    private grid = new CrushGrid(6, 5, WMCrushProblem.assetNames);
    private clickedIds: string[] = [];

    postConstruct() {
        this.addChild(this.grid);
        this.pivot = RectangleUtils.getPoint(this.getBounds()); //new Point(bounds.width / 2, bounds.height / 2);
        this.position = RectangleUtils.getPoint(this.problemRect);

        this.controller.signals.responseAnalyzed.add(args => {
            if (args.correct) { // && args.finished
                this.clickedIds.forEach(id => {
                    const item = this.items.get(id);
                    if (item) this.grid.removeItem(item.button);
                })
            }
        });

        this.controller.signals.phaseChange.add(async args => {
            // console.log("phaseChange", args.phase);
            if (args.phase === Phase.preStimulus) {
                this.clickedIds = [];
                await this.fillGrid();
            }
        });
    }

    private async fillGrid() {
        await this.grid.refill(15); // arg.items.length
        // randomize order
        const randomized = RndUtils.randomize(this.grid.items);
        randomized.forEach((o, i) => { 
            o.id = `${i}`;
            o.clicked.removeAll();
            o.clicked.add(() => {
                this.clickedIds.push(o.id);
                this.controller.click(o.id);
            });
         });
        this.items = MapUtils.create(this.grid.items.map(o => ({ button: o, item: undefined })), item => item.button.id);
    }

    async createItemsPublic(arg: AddItemArgs) { }
}

export class WMCrushButton extends WMButton {
    public speedY = 0;
    public isFrozen = false;
    private textureHeight = 0;

    constructor(assetName: string = "", private size: number = 50) {
        const baseAsset = AssetLoader.getAssetOrThrow(assetName + ".png").data;
        const overAsset = AssetLoader.getAssetOrThrow(assetName + "_hilite.png").data;
        super(baseAsset, baseAsset, overAsset, overAsset);

        this.textureHeight = this.textureHeight;

        const orgSize = Math.max(this.width, this.height);
        this.scale = this.size / orgSize;
        this.updateGraphics();
    }

    updateGraphics() {
        super.updateGraphics();
        this.pivot = { x: this.size * 0.5, y: this.size * 0.5};
    }
}

export class CrushGrid extends ContainerBase {
    private gridUnitSize = 80;
    private lanes: CrushLane[] = [];

    constructor(private gridWidth = 6, public gridHeight = 5, private assetNames: string[]) {
        super();
        this.createBackground();
        this.createLanes();
    }

    private createBackground() {
        const graphics = new Graphics();
        const buffer = 10; // Settings.defaultBuffer
        graphics.fill({ color: 0xffffff, alpha: 0.1});
        graphics.rect(-buffer, -buffer, this.gridWidth * this.gridUnitSize + buffer * 2, this.gridHeight * this.gridUnitSize + buffer * 2);
        graphics.fill();
        this.addChild(graphics);
    }

    private createLanes() {
        for (let i = 0; i < this.gridWidth; i++) {
            const lane = new CrushLane(this.gridUnitSize, this.gridHeight);
            lane.x = i * this.gridUnitSize + this.gridUnitSize * 0.5;
            lane.y = -this.gridUnitSize * 0.5;
            this.lanes.push(lane);
            this.addChild(lane);
        }
    }

    async refill(minCount: number) {
        if (this.items.length < minCount){
            await this.fillGrid(minCount - this.items.length);
        } else {
            await DoLater.delay(500);
        }
    }

    get items() { return this.lanes.map(o => o.items).flat(); }

    removeItem(item: WMButton) {
        this.lanes.forEach(o => o.removeItem(item));
    }

    private async fillGrid(numItems: number) {
        if (!this.lanes.length) throw new Error("No lanes");
        const promises = ArrayUtils.range(0, numItems - 1).map(o => {
            const freeLanes = this.lanes.filter(o => this.gridHeight - o.numItems > 0);
            if (!freeLanes.length) throw new Error("No free lanes");
            const randomLane = RndUtils.randomItem(freeLanes);
            return randomLane.addItem(RndUtils.randomItem(this.assetNames), o * 50);
        })
        await Promise.all(promises);
    }
}

export class CrushLane extends ContainerBase {
    public items: WMCrushButton[] = [];

    constructor(private gridUnitSize: number, private maxNumItems: number) {
        super();
    }

    async addItem(assetName: string, delay = 0) {
        await DoLater.delay(delay);

        const unitSize = this.gridUnitSize;
        const item = new WMCrushButton(assetName, unitSize * 0.9);
        item.enabled = false;
        item.id = "N/A";

        item.y = unitSize * (this.maxNumItems - this.items.length) - 100; //-1 * this.items.length * unitSize + 400 - 80;
        this.addChild(item);
        this.items.push(item);
    }

    removeItem(item: WMButton) {
        const itemPos = this.items.indexOf(item as WMCrushButton);
        if (itemPos < 0) return;

        const cloud  = new CloudEffect();
        cloud.x = item.x;
        cloud.y = item.y;
        this.addChild(cloud);

        item.dispose();
        this.items.splice(itemPos, 1);

        this.items.forEach(item => {
            item.isFrozen = false;
            item.alpha = 1;
        });
    }

    update(delta: number) {
        const gravity = 4.0;
        const bounceFactor = 0.35;
        const fallSpeedMultiplier = 0.026;
        const acc = gravity * delta * fallSpeedMultiplier;
        this.items.forEach((item, i) => {
            if (item.isFrozen) return;
            let bouncePos = this.gridUnitSize * (this.maxNumItems - i);
            item.speedY += acc;
            item.y += item.speedY;
            if (item.y > bouncePos) {
                item.y = bouncePos;
                if (Math.abs(item.speedY) <= acc * 10) {
                    item.speedY = 0;
                    item.y = bouncePos;
                    item.isFrozen = true;
                } else {
                    item.y = bouncePos - 1;
                    item.speedY = item.speedY * -bounceFactor;
                }
            }
        });
    }

    getItemAt(pos: number) { return this.items.length - 1 < pos ? null : this.items[pos]; }
    get numItems() { return this.items.length; }
}