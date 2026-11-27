import { Container, Graphics, Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { VList } from "../lib/graphics/ui/VList";
import { RndUtils } from "../logiclib/utils";
import { ProblemStimuliResponseBase } from "./verbal/ProblemStimuliResponseBase";
import { HList } from "../lib/graphics/ui/HList";
import { ClickableBehavior } from "../lib/graphics/behaviors/ClickableBehavior";
import { DoLater } from "../lib/DoLater";
import { TouchAnimation } from "../ui/TouchAnimation";
import { StarAnimation } from "../vektor/StarAnimation";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { Tweener } from "../lib/Tweener";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../logiclib/controllers/agnosticGameController";

type LayoutOptions = "Fit" | "SizeDown" | "SizeUp" | "Center";

export interface ISS {
    shape: number;
    graphemes: number[];
}
export interface IRotateShapeStimuli {
    roundness: number;
    correctIndex: number;
    alternatives: ISS[];
    rotations: number[];
    difficulty: number;
    id: string;
}

export class ProblemRotateShape extends ContainerBase { // ProblemStimuliResponseBase
    private colorPairs: [number, number][] = [[0xFC9D9A, 0x83AF9B], [0x6E4B43, 0xDECEBD], [0xD1F2A5, 0xFFC48C], [0xEEC290, 0xCCC68D], [0x99B2B7, 0xD9CEB2]];
    private colorPair: [number, number];
    private stimuliAlternativesGap = 10;
    private alternativesGap = 10;

    private showDemoAnimation = false;
    private stimuliRotation = 0;
    private stimuliShape: Point[] = [];

    private alternativeRotations: number[] = [];
    private alternativeShapes: Point[][] = [];

    private correctAlternativeIndex: number = 0;

    private alternatives: ShapeAlternative[] = [];
    private stimuliTarget?: ShapeAlternative;

    constructor(private controller: AgnosticGameController) {
        super();
        // this.correctBeforeNext = true;
        this.colorPair = RndUtils.randomItem(this.colorPairs);
        this.controllerHookup(controller.signals);
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.add(async args => {
            // console.log("ASAS", args);
            const def = <IRotateShapeStimuli>(args.stimuli.item || args.stimuli) || this.stimuli;
        //     const def = <IRotateShapeStimuli>{
        // "id"          : "795",
        // "correctIndex": 0,
        // "difficulty"  : 5.463334,
        // "alternatives": [{
        //     "shape": -4,
        //     "graphemes": [-6, 14, -1, 16]
        // }, {
        //     "shape"    : 4,
        //     "graphemes": [-6, 14, -1, 16 ]
        // }, {
        //     "shape"    : -4,
        //     "graphemes": [6, 14, -1, 16 ]
        // }
        // ],
        // "rotations"   : [89, 410, 293, 228]
        // };
            await this.prepare(def);
            this.addContent();
        }, this);
    }

    private stimuli?: IRotateShapeStimuli;
    private async prepare(stimuli: IRotateShapeStimuli) {
        this.stimuli = stimuli;
        this.correctAlternativeIndex = stimuli.correctIndex;
        const correct = stimuli.alternatives[stimuli.correctIndex];
        const correctPath = ProblemDefinitionVisioSpatial.createPathFrom(correct, stimuli.roundness);
        if (correctPath == null) throw new Error("No path for stimulus")
        this.stimuliShape = correctPath;
        this.alternativeShapes = stimuli.alternatives
            .map(o => ProblemDefinitionVisioSpatial.createPathFrom(o, stimuli.roundness))
            .filter(o => o != null);

        const getAngle = (o: number) => (o + 45) / 180 * Math.PI;
        this.stimuliRotation = getAngle(stimuli.rotations[0]);
        this.alternativeRotations = this.alternativeShapes.map((o, i) => getAngle(stimuli.rotations[i % stimuli.rotations.length]));
        // for (let i = 0; i < this.alternativeShapes.length; i++) {
        //     this.alternativeRotations.push((problemDef.rotations[(i % (problemDef.rotations.length - 1)) + 1] + 45)/ 180 * Math.PI);
        // }
    }

    set inputEnabled(value: boolean) {
        // this._inputEnabled = value;
        this.alternatives.forEach(o => o.interactive = value);
    }

    // async onStimuli(t: any = null) { this.showHintAnimation(); }
    // public onResponse(t: any = null) { this.alternatives.forEach((o) => o.interactive = true);  }

    public addContent() {
        const contentContainer = new VList(this.stimuliAlternativesGap, "CENTER");

        const stim = this.addStimuliContent();
        contentContainer.addChild(stim);
        contentContainer.addChild(this.addAlternatives());

        const problemRect = new Rectangle(100, -100, 800, 700); //TODO:

        const bounds = contentContainer.getLocalBounds();
        const size = new Point(bounds.width - bounds.x, bounds.height - bounds.y);
        const maxSize = new Point(problemRect.width - 40, problemRect.height - 40);
        if(size.x > maxSize.x || size.y > maxSize.y)
            contentContainer.scale = Math.min(maxSize.x / size.x, maxSize.y / size.y);

        this.addChild(contentContainer);
        const rect = problemRect.clone();
        rect.y += 200;
        rect.height -= 200;
        this.fitInRect(contentContainer, rect);
        //this.centerItem(contentContainer);
    }

    fitInRect(object: Container, rect: Rectangle, options: LayoutOptions = "Fit") {
        const bounds = object.getLocalBounds();

        let scale = 1;
        if (options == "Fit")
            scale = Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y));
        if (options == "SizeDown")
            scale = Math.min(1, Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y)));
        if (options == "SizeUp")
            scale = Math.max(1, Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y)));
        if (options == "Center")
            scale = 1;
        object.scale = scale;
        object.position = new Point(rect.x + (rect.width - object.width)/2,rect.y + (rect.height - object.height)/2);
    }

    private addStimuliContent() {
        this.stimuliTarget = new ShapeAlternative(this.stimuliShape, 0x413D3D, this.stimuliRotation, this.colorPair[1]);
        this.stimuliTarget.label = "Target";
        return this.stimuliTarget;
    }

    private addAlternatives() {
        const vlist = new VList(this.alternativesGap,"CENTER");

        let alternativesContainer: HList | null = null;
        alternativesContainer = new HList(this.alternativesGap, "CENTER");
        vlist.addChild(alternativesContainer);
        let bgSize = 0;
        for(let i = 0; i < this.alternativeRotations.length; i++) {
            const alternativesDisplayObject = new ShapeAlternative(this.alternativeShapes[i], this.colorPair[1], this.alternativeRotations[i]);
            alternativesDisplayObject.label = `${i}`;
            const bounds = alternativesDisplayObject.getBounds();
            bgSize = Math.max(bounds.width - bounds.x, bounds.height - bounds.y,bgSize);
            alternativesContainer.addChild(alternativesDisplayObject);
            const clickableComponent = new ClickableBehavior(alternativesDisplayObject, alternativesDisplayObject);
            clickableComponent.touchDown.add((() => {
                let currentIndex = i;
                return () => {
                    // ServiceProvider.instance.audio.play(`input_button_${RndUtils.randomRange(1, 4)}`, { category: "fx"});
                    this.inputEnabled = false;
                    const alternative = this.alternatives[currentIndex];
                    const targetPos = alternative.toLocal((<any>this.stimuliTarget).toGlobal(new Point(0, 0)));
                    let isCorrect = currentIndex == this.correctAlternativeIndex;
                    this.alternatives[currentIndex].tweenShape(targetPos, this.stimuliRotation, isCorrect);
                    new DoLater(this, () => {
                        this.respond(currentIndex);
                        if (isCorrect) {
                        } else {
                            this.inputEnabled = true;
                        }
                    }, 1000);
                };
            })());
            this.alternatives.push(alternativesDisplayObject);
        }
        alternativesContainer.updateLayout();
        return vlist;
    }

    private respond(index: number) {
        this.controller.respond(`${index}`);
    }

    public onInput() {
        this.stopDemoAnimation();
        //super.onInput();
    }

    private demoAnimation?: TouchAnimation;

    public updateStarOrigin() {
        StarAnimation.origin = new Point(300, 300); // TODO: CognitionMattersApp.getScreenPos(this.stimuliTarget);
    }

    private showHintAnimation() {
        if(!this.showDemoAnimation || this.demoAnimation)
            return;
        const correctItem = this.alternatives[this.correctAlternativeIndex];

        this.demoAnimation = new TouchAnimation();

        const problemRect = new Rectangle(100, 100, 600, 500); // TODO:
        ProblemStimuliResponseBase.centerItem(this.demoAnimation, problemRect);
        this.addChild(this.demoAnimation);

        this.demoAnimation.addWaitCommand(0.1)
            .addMoveToTargetCommand(correctItem)
            .addWaitCommand(0.3)
            .addTouchCommand()
            .addWaitCommand(0.3)
            .start();
    }

    stopDemoAnimation() {
        this.showDemoAnimation = false;
        DoLater.clearCallsToFunction(this, this.showHintAnimation);
        if(this.demoAnimation != null) {
            this.demoAnimation.dispose();
            this.demoAnimation = undefined;
        }
    }

    dispose() {
        this.stopDemoAnimation();
        super.dispose();
    }
}

class ShapeAlternative extends ContainerBase {
    private shape?: Graphics;
    private bgSize: number = 0;

    private __rotation = 0;
    get shapeRotation() { return this.__rotation; }

    constructor(polygons: Point[], private shapeColor: number, rotation: number, addBackgroundWithColor?: number) {
        super();
        this.shape = this.createShape(polygons, shapeColor);
        let bounds = this.shape.getBounds();
        rotation = rotation % (Math.PI * 2)
        this.__rotation = rotation;
        // TODO: this.hitArea = bounds.clone();

        // this.shape.pivot = new Point(bounds.width * 0.5 + bounds.x, bounds.height * 0.5 + bounds.y);
        //this.shape.position = { x: 200, y: 200 };
        this.shape.rotation = rotation;
        this.shapeColor = shapeColor;

        if (addBackgroundWithColor) {
            bounds = this.shape.getBounds();
            this.bgSize = Math.max(bounds.width - bounds.x, bounds.height - bounds.y);

            const background = this.createBackground(this.bgSize, addBackgroundWithColor);
            // background.position = { x: -200, y: -200 };
            //background.pivot = new Point(400, 400);
            // console.log("piv", bounds.width, bounds.height, bounds);
            background.pivot = new Point(bounds.width * 0.8, bounds.height * 0.8);
            // background.pivot = new Point(bounds.width * 0.5 + bounds.x, bounds.height * 0.5 + bounds.y);
            this.addChild(background);
        }
        this.addChild(this.shape);
    }

    public tweenShape(targetPosition: Point, targetRotation: number, isCorrect: boolean) {
        if (!this.shape) return;
        const originalPosition = this.shape.position.clone();
        const originalRotation = this.shape.rotation;

        console.log("rot", targetRotation, originalRotation);
        if (targetRotation > Math.PI * 2 && originalRotation > Math.PI * 2) {
            console.log("warn");
            targetRotation -= Math.PI;
        }
        // while (Math.abs(targetRotation - originalRotation) > Math.PI) {
        //     targetRotation += Math.PI * (originalRotation > targetRotation ? 1 : -1);
        //     console.log("frot", targetRotation);
        // }
        Tweener.addTween(this.shape, {time: 0.7, x: targetPosition.x, y: targetPosition.y, rotation: targetRotation, onComplete: () => {
            if (!isCorrect) {
                if (this.shape) {
                    Tweener.addTween(this.shape, { delay: 0.3, time: 1, x: originalPosition.x, y: originalPosition.y, rotation: originalRotation });
                }
            } else {
                const bg = this.createBackground(this.bgSize, this.shapeColor);
                const bounds = bg.getBounds();
                bg.pivot = new Point(bounds.width * 0.5 + bounds.x, bounds.height * 0.5 + bounds.y);
                bg.position = targetPosition;
                bg.alpha = 0;
                Tweener.addTween(bg, {alpha: 1, time: 0.1});
            }
        }});
    }

    private createBackground(size: number, shapeColor: number): Graphics {
        return new Graphics()
            .setStrokeStyle({ width: 5, color: 0x000000, alpha: 1 })
            .fill({ color: shapeColor, alpha: 0.5})
            .roundRect(0, 0, size, size, 20)
            .fill();
    }

    private createShape(polygons: Point[], shapeColor: number): Graphics {
        const gfx = new Graphics();
        gfx.fill({ color: shapeColor, alpha: 1 });
        gfx.setStrokeStyle({ width:3, color: 0x000000, alpha: 1 });
        gfx.moveTo(polygons[1].x, polygons[1].y);
        for (let i = 4; i < polygons.length; i += 3) {
            gfx.bezierCurveTo(polygons[i - 2].x, polygons[i - 2].y, polygons[i - 1].x, polygons[i - 1].y, polygons[i].x, polygons[i].y);
        }
        gfx.bezierCurveTo(polygons[polygons.length - 1].x, polygons[polygons.length - 1].y, polygons[0].x, polygons[0].y, polygons[1].x, polygons[1].y);
        gfx.fill();
        return gfx;
    }
}

class ProblemDefinitionVisioSpatial {
    static createPathFrom(item: ISS, roundness: number = 0.5) {
        return this.createPath(Math.abs(item.shape), item.graphemes, item.shape < 0, roundness);
    }

    private static createPath(sideCount: number, graphemes: number[], flip: boolean, roundness: number = 0.5): Point[] | null {
        if (sideCount < 3)
            return null;
        while (sideCount > graphemes.length)
            graphemes.push(0);
        while (sideCount < graphemes.length)
            graphemes.splice(Math.abs(sideCount));

        const baseShape = this.getBaseShape(sideCount);
        this.populateBaseShape(baseShape, graphemes);
        this.smoothShape(baseShape, roundness);
        if(flip) this.flipShape(baseShape);

        for (let i = 0; i < baseShape.length; i++) {
            baseShape[i].x *= 100;
            baseShape[i].y *= 100;
        }
        return baseShape;
    }

    static getBaseShape(sideCount: number): Point[] {
        const corners: Point[] = [];
        const stepLength = Math.PI * 2 / sideCount;
        for (let i = 0; i < sideCount; i++) {
            corners.push(new Point(Math.cos(stepLength * i), Math.sin(stepLength * i)));
            corners.push(new Point(Math.cos(stepLength * i), Math.sin(stepLength * i)));
            corners.push(new Point(Math.cos(stepLength * i), Math.sin(stepLength * i)));
        }
        return corners;
    }

    static flipShape(shape: Point[]) {
        const sinRot = Math.sin(Math.PI * 0.5);
        const cosRot = Math.cos(Math.PI * 0.5);
        for (let i = 0; i < shape.length; i++){
            shape[i].y = -shape[i].y;
            const x = shape[i].x;
            shape[i].x = shape[i].x * cosRot - shape[i].y * sinRot;
            shape[i].y = x * sinRot + shape[i].y * cosRot;
        }
    }

    private static populateBaseShape(shape: Point[], graphemes: number[]) {
        for (let i = graphemes.length - 1; i >= 0; i--) {
            const current = i * 3;
            const next = ((i - 1) == -1 ? shape.length - 1 : (i * 3- 1) );//(i + 1) == graphemes.length ? 0 : i + 1;//
            const direction = new Point(shape[next].x - shape[current].x, shape[next].y - shape[current].y);
            const center = new Point(shape[current].x + direction.x * 0.5, shape[current].y + direction.y * 0.5);
            const currentGrapheme = this.graphemes[Math.abs(graphemes[i])];

            const rotation = Math.atan2(direction.y, direction.x);
            const sinRot = Math.sin(rotation);
            const cosRot = Math.cos(rotation);
            const scale = Math.sqrt(direction.x * direction.x + direction.y * direction.y);

            if (graphemes[i] < 0) {
                for (let u = 0; u < currentGrapheme.length; u++) {
                    const xPoint = (currentGrapheme[u].x * cosRot - currentGrapheme[u].y * sinRot) * scale + center.x;
                    const yPoint = (currentGrapheme[u].x * sinRot + currentGrapheme[u].y * cosRot) * scale + center.y;
                    shape.splice(current, 0, new Point(xPoint, yPoint));
                }
            } else {
                for (let u = currentGrapheme.length -1; u >= 0 ; u--) {
                    const xPoint = (-currentGrapheme[u].x * cosRot - currentGrapheme[u].y * sinRot) * scale + center.x;
                    const yPoint = (-currentGrapheme[u].x * sinRot + currentGrapheme[u].y * cosRot) * scale + center.y;
                    shape.splice(current , 0, new Point(xPoint, yPoint));
                }
            }
        }

        for (let i = shape.length; i >= 0; i--) {
            if ((i - 1) % 3 == 0) {
                const node = shape[i];
                const prevNodeIndex = i - 3 > 0 ? i - 3:shape.length -2;
                const prevNode = shape[prevNodeIndex];
                if (Math.abs(node.x - prevNode.x) + Math.abs(node.y - prevNode.y) < .1) {
                    shape[prevNodeIndex + 1] = shape[i + 1];
                    shape.splice(i-1,3);
                }
            }
        }
    }

    public static smoothShape(baseShape: Point[], roundness: number) {
        if (roundness == 0)
            return;

        const normalize = (point: Point, size: number = 1) => {
            const mag = Math.sqrt(point.x * point.x + point.y * point.y);
            if (mag == size)
                return;
            const scale = size / mag;
            point.x *= scale;
            point.y *= scale;
        };

        const sqrMagnitude = (point: Point) => { return point.x * point.x + point.y * point.y; };
        for (let i = baseShape.length; i >= 0; i--){
            if ((i-1) % 3 == 0) {
                const edge = baseShape[i];
                const controlPointIn = baseShape[i - 1].clone();
                const controlPointOut = baseShape[i + 1].clone();
                controlPointIn.x -=edge.x;
                controlPointIn.y -=edge.y;
                controlPointOut.x -=edge.x;
                controlPointOut.y -=edge.y;
                //dup the point
                const prevNode = i - 3 > 0 ? i - 3 : baseShape.length - 2;
                const nextNode = i + 3 < baseShape.length ? i + 3 : 1;

                let nextDir = new Point(baseShape[nextNode].x  - baseShape[i].x, baseShape[nextNode].y - baseShape[i].y);
                let prevDir = new Point(baseShape[prevNode].x - baseShape[i].x, baseShape[prevNode].y - baseShape[i].y);
                if (sqrMagnitude(controlPointOut) > 0.1) { nextDir = controlPointOut; }
                normalize(nextDir, roundness);
                baseShape[i+1].x += nextDir.x;
                baseShape[i+1].y += nextDir.y;
                baseShape.splice(i + 1, 0, new Point(baseShape[i].x + nextDir.x, baseShape[i].y + nextDir.y ));
                baseShape.splice(i, 0, new Point(edge.x, edge.y));

                if (sqrMagnitude(controlPointIn) > 0.1) { prevDir= controlPointIn; }
                normalize(prevDir, roundness);
                baseShape[i-1].x += prevDir.x;
                baseShape[i-1].y += prevDir.y;
                baseShape.splice(i, 0, new Point(baseShape[i].x + prevDir.x, baseShape[i].y + prevDir.y));
            }
        }
    }

    private static get graphemes(): Point[][] {
        const TopLeft = new Point(-0.5, 1);
        const TopMid = new Point(0, 1);
        const TopRight = new Point(0.5, 1);

        const MidLeft = new Point(-0.5, .5);
        const MidMid = new Point(0,.5);
        const MidRight = new Point(0.5, .5);

        const BotLeft = new Point(-0.5, 0);
        const BotMid = new Point(0, 0);
        const BotRight = new Point(0.5, 0);

        return [
            [],
            [//A
                MidLeft, MidLeft, MidMid,
                BotMid, BotRight, BotRight],
            [//B
                TopLeft, TopLeft, TopLeft,
                BotRight, BotRight, BotRight],
            [//D,
                MidLeft, MidLeft, MidLeft,
                MidMid, MidMid, new Point(0.25, 0.5),
                new Point(0.5, 0.25), BotRight, BotRight],
            [//E
                TopLeft, TopLeft, TopMid,
                MidRight, BotRight, BotRight],
            [//F
                MidMid, MidMid, MidMid,
                MidRight, MidRight, MidRight],
            [//G
                TopLeft, TopLeft, MidLeft,
                BotMid, BotRight, BotRight],
            [//H
                MidLeft, MidLeft, MidLeft,
                MidMid, MidMid, new Point(0, 0.25),
                new Point(0.25, 0), BotRight, BotRight],
            [//I
                BotMid, BotMid, BotMid,
                MidMid, MidMid, MidMid,
                MidRight, MidRight, MidRight],
            [//J
                MidMid, MidMid, new Point(0.25,0.5),
                new Point(0.5, 0.25), BotRight, BotRight],
            [//K
                MidLeft, MidLeft, new Point(-0.5, .8),
                new Point(0, .8), MidMid, MidMid,
                BotMid, BotMid, new Point(0, .3),
                new Point(0.5, .3), BotRight, BotRight],
            [//L
                MidMid, MidMid, MidMid,
                BotMid, BotMid, BotMid,
                TopRight, TopRight, TopRight],
            [//M
                TopMid, TopMid, TopMid,
                MidMid, MidMid, MidMid],
            [//1
                new Point(-.25, 0), new Point(-.25, 0), new Point(-.25, 0),
                MidMid, MidMid, MidMid,
                new Point(.25, 0), new Point(.25, 0), new Point(.25, 0)],
            [//3
                BotLeft, BotLeft, new Point(-0.5, .3),
                new Point(0, .3), BotMid, new Point(0, .3),
                new Point(0.5, .3), BotRight, BotRight],
            [//4
                new Point(-0.25, 0), new Point(-0.25, 0), new Point(-0.25, 0),
                new Point(-0.25, .5), new Point(-0.25, .5), new Point(-0.25, .5),
                new Point(0.25, .5), new Point(0.25, .5), new Point(0.25, .5),
                new Point(0.25, 0), new Point(0.25, 0), new Point(0.25, 0)],
            [//5
                MidLeft, MidLeft, MidLeft,
                MidRight, MidRight, MidRight],
            [//6
                BotLeft, BotLeft, MidLeft,
                MidRight, BotRight, BotRight],
            [//7
                MidMid, MidMid, MidMid],
            [//8
                new Point(-0.25, .5), new Point(-0.25, .5), new Point(-0.25, .5),
                BotMid, BotMid, BotMid,
                new Point(0.25, .5), new Point(0.25, .5), new Point(0.25, .5)],
            [//?
                new Point(-0.25, 0), new Point(-0.25, 0), new Point(-0.25, 0.3),
                new Point(0.25, 0.3), new Point(0.25, 0), new Point(0.25, 0)],
            [//9
                BotLeft, BotLeft, new Point(-0.3, 0),
                new Point(0, 0.3), MidMid, new Point(0, 0.3),
                new Point(0.3, 0), BotRight, BotRight
            ],
            [//10
                MidLeft, MidLeft, BotLeft,
                BotRight, MidRight, MidRight],
        ];
    }
}