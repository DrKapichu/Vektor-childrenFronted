import { Bounds, Graphics, Rectangle, Sprite } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { DragHandle } from "./DragHandle";
import { ArrowsUnit } from "./ArrowsUnit";
import { DoLater } from "../../lib/DoLater";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { MathUtils } from "../../logiclib/utils";
import { Styles } from "./Styles";
import { ErrorEffect } from "../ErrorEffect";
import { ThemeText } from "../../ui/ThemeText";
import { SignalX1 } from "../../logiclib/signals";
import { Numberline } from "./Numberline";

export class DraggableBarComponent extends ContainerBase {
    public lastAcceptedValue = 0;
    public currentValue = 0;
    public alternateValues: number[] = [];

    public container: ContainerBase;
    public upperHandle?: DragHandle;
    public units: ArrowsUnit[] = [];
    
    private _answered = new SignalX1<number>();
    public answered = this._answered.consumer;
    
    private _sameAnswer = new SignalX1<number>();
    public sameAnswer = this._sameAnswer.consumer;

    private stepCount = 1;
    private unitCount = 1;
    private fiveMarkerGraphics: Graphics;
    private fiveMarkerColor: number = Styles.numberline.color;
    private fiveMarkers: number[] = [];

    constructor(public lineWidth: number, public lineHeight: number, public min: number, public max: number, public stepLength: number,
        firstAlternativeFilled: number, public nlFreq: number, public nlDec: number, public nlFrac: number, nlFiveMarker: number | string)
    {
        super();
        if (typeof(nlFiveMarker) == "string") {
            this.fiveMarkers = nlFiveMarker.split("+").map(o => Number(o));
        } else {
            this.fiveMarkers.push(nlFiveMarker);
        }

        this.fiveMarkerGraphics = new Graphics();
        this.addChild(this.fiveMarkerGraphics);

        this.container = new ContainerBase();
        this.addChild(this.container);

        this.init();
    }

    private init() {
        const gap = 1;

        this.unitCount = this.max - this.min;
        this.stepCount = (this.unitCount) / this.stepLength;
        const unitWidth = Math.max((this.lineWidth - gap * (this.unitCount)), 1) / this.unitCount;
        const unitHeight = this.lineHeight;

        const frameRender = new ThemeText(); // TODO: create unit class with different states
        frameRender.text = "";
        frameRender.backgroundBitmap = "buttonFrame05.png";
        frameRender.backgroundRect = new Rectangle(14, 14, 1, 1);
        frameRender.fixedWidth = unitWidth;
        frameRender.fixedHeight = unitHeight;
        let unitTexturePositive = frameRender.getRendered();

        frameRender.backgroundBitmap = "buttonFrame01.png";
        let unitTextureNegative = frameRender.getRendered();

        frameRender.backgroundBitmap = "buttonFrame03.png";
        let unitTextureDragged = frameRender.getRendered();

        if (this.stepLength < 1) {
            const lineWidth = 1;
            const mask = new Graphics();
            const steps = 1 / this.stepLength;
            let sprite = new Sprite(unitTextureDragged);
            const bound = sprite.getLocalBounds();
            mask.fill({ color: Styles.helpLine.color, alpha: Styles.helpLine.lowStepAlpha});
            for (let i = 1; i < steps; i++) {
                mask.rect(i * bound.width / steps - lineWidth ,1, lineWidth, bound.height - 4);
            }
            mask.fill();

            sprite.addChild(mask);
            unitTextureDragged = SceneGraph.snapShotWithRenderer(null, sprite);
            
            sprite = new Sprite(unitTexturePositive);
            sprite.addChild(mask);
            unitTexturePositive = SceneGraph.snapShotWithRenderer(null, sprite);

            sprite = new Sprite(unitTextureNegative);
            sprite.addChild(mask);
            unitTextureNegative = SceneGraph.snapShotWithRenderer(null, sprite);
        }

        let bounds: Bounds | null = null;

        for (let i = 0; i < this.unitCount; i++) {
            const unit = new ArrowsUnit(unitTextureDragged, (this.min + i) < 0 ? unitTextureNegative : unitTexturePositive);
            unit.position.x = i * (unitWidth + gap) + gap * 0.5;
            if (!bounds)
                bounds = unit.getLocalBounds();

            this.container.addChild(unit);
            this.units.push(unit);
        }
        if (!bounds) throw new Error("no bounds"); // bounds = new Bounds(0, 0, 100, 100);
        this.container.position.y = -8;
        // needed to remove this... this.container.position.x -= (bounds.width - unitWidth) * 0.5;

        const line = new Numberline(this.lineWidth, 22, 3, this.min, this.max, this.nlFreq, this.nlDec, this.nlFrac);
        line.position.y = this.lineHeight + 6;


        this.upperHandle = new DragHandle(this.lineWidth, this.min, this.max, this.stepLength);
        this.upperHandle.position.y = this.lineHeight + 20;
        this.upperHandle.moved.add(pos => this.onUpperHandleMoved(pos)); //, this);
        this.upperHandle.released.add(pos => this.onUpperHandleReleased(pos)); //, this);
        this.upperHandle.setPosition(0, true);
        this.addChild(this.upperHandle);
        this.addChild(line);

        this.updateUnits();
    }

    private positionHistory: { time: number, position: number, elapsed: number }[] = [];
    private onUpperHandleMoved(pos: number) {
        if (pos == this.currentValue) return;
        this.positionHistory.push({ time: Date.now(), position: pos, elapsed: 0 });
        this.currentValue = pos;
        this.updateUnits();
    }

    private onUpperHandleReleased(pos: number) {
        this.alternateValues = [];
        if (this.positionHistory.length > 0) {
            for (let i = 0; i < this.positionHistory.length - 1; i++) {
                this.positionHistory[i].elapsed = this.positionHistory[i + 1].time - this.positionHistory[i].time;
            }
            this.positionHistory[this.positionHistory.length - 1].elapsed = Date.now() - this.positionHistory[this.positionHistory.length - 1].time;
            if (this.positionHistory.length > 1) {
                const lastIndex = this.positionHistory.length - 1;
                //TODO: implement App.instance.updateManager.history, use it to tweak ms limits (low FPS means ms limits must be higher)
                const elapsedCutoffTotal = 100;
                const elapsedAccept = 500;
                if (this.positionHistory[lastIndex].elapsed < elapsedCutoffTotal) {
                    //find if there's a position in the near past where we've hovered for a significant amount of time

                    //TODO: more advanced algo that checks multiple steps back in history
                    //const elapsedCutoffPerItem = 40;
                    //const totalElapsed = 0;
                    //for (const i = this.positionHistory.length - 1; i > 0; i--) {
                    //    const item = this.positionHistory[i];
                    //    totalElapsed += item.elapsed;
                    //    if (item.elapsed
                    //    if (totalElapsed < elapsedCutoffTotal && item.elapsed < elapsedCutoffPerItem) {
                    //    }
                    //}

                    if (this.positionHistory[lastIndex - 1].elapsed > elapsedAccept) {
                        this.alternateValues = [pos];
                        pos = this.positionHistory[lastIndex - 1].position;
                        this.upperHandle && this.upperHandle.setPosition(pos, true);
                    }
                }
            }
        }
        this.positionHistory = [];
        if (pos == this.lastAcceptedValue) {
            this._sameAnswer.dispatch(pos);
            return;
        }
        this.currentValue = pos;

        this._answered.dispatch(this.currentValue);

        this.updateUnits();
    }

    public updateUnits() {
        for (let i = 0; i < this.unitCount; i++) {
            const unit = this.units[i];
            const indexValue = this.min + i;
            if (indexValue >= 0) {
                unit.progress = this.currentValue > indexValue ? this.currentValue - indexValue : 0;
                unit.validatedProgress = this.lastAcceptedValue > indexValue ? this.lastAcceptedValue - indexValue : 0;
            } else if (indexValue < 0) {
                unit.progress = this.currentValue < indexValue + 1 ? this.currentValue - (indexValue + 1) : 0;
                unit.validatedProgress = this.lastAcceptedValue < indexValue + 1 ? this.lastAcceptedValue - (indexValue + 1) : 0;
            }
            unit.updateGraphics();
        }

        this.fiveMarkerGraphics.clear();
        this.fiveMarkerGraphics.fill({ color: this.fiveMarkerColor, alpha: 1 });

        for(let u = 0; u < this.fiveMarkers.length;u++) {
            if (this.fiveMarkers[ u ] == -1)
                continue;
            const markerLength = this.fiveMarkers[ u ];
            const first = this.lastAcceptedValue - this.min;
            const dif = this.currentValue - this.lastAcceptedValue;
            let last = first + (dif - dif % (markerLength));
            if (MathUtils.approximately(dif % markerLength, markerLength)) {
                last += markerLength;
            }
            if (last - first == 0) {
                continue;
            }
            let x = this.lineWidth / this.stepCount * first / this.stepLength;
            const y = -30;
            let w = this.lineWidth / this.stepCount * (last - first) / this.stepLength;
            const h = 3;

            for (let i = 0; i <= Math.abs(last - first) / this.stepLength + 0.005; i += markerLength / this.stepLength) {
                if (markerLength == 5)
                    this.fiveMarkerGraphics.rect(x + i * w / (Math.abs(last - first) / ( this.stepLength)) - 1, y, 2, 15);
                else
                    this.fiveMarkerGraphics.rect(x + i * w / (Math.abs(last - first) / ( this.stepLength)) - 2, y - 15, 4, 30);
            }

            if (w < 0) {
                x += w;
                w = -w;
            }
            this.fiveMarkerGraphics.rect(x, y, w, h);
        }
        this.fiveMarkerGraphics.fill();
    }

    set active(value: boolean) {
        if (this.upperHandle) this.upperHandle.interactive = value;
    }

    // public addDemoAnimation(problem: ProblemBase, correct:string) {
    // }

    public async onError() {
        this.active = false;
        new ErrorEffect(this.container);
        await DoLater.delay(700);
        this.resetToLastAccepted();
        //new DoLater(this, this.resetToLastAccepted, 0.7);
    }

    public resetToLastAccepted () {
        this.currentValue = this.lastAcceptedValue;
        this.updateUnits();
        this.upperHandle && this.upperHandle.setPosition(this.currentValue, true);
        this.active = true;
    }

    public dispose () {
        super.dispose();
        // this.upperHandle = null;
        // this.container = null;
        this._answered.dispose();
        // this.answered = null;
    }
}
