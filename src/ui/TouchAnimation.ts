import { Container, Point } from "pixi.js";
import { Transitions, Tweener } from "../lib/Tweener";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { Signal } from "../lib/Signal";
import { DoLater } from "../lib/DoLater";
import { SceneGraph } from "../lib/graphics/SceneGraph";
import { CircleEffect } from "./effects/ParticleExplosion";

export interface ICommand {
    get type(): string;
}
export abstract class ToTarget implements ICommand {
    abstract get type(): string;
    constructor(public duration: number = 1,
        public transition: Transitions = "easeInOutExpo",
        public offset: Point = new Point(0, 0),
        public target?: Container) {}
}
export class SetPosition implements ICommand {
    constructor(public x: number = 0, public y: number = 0) {
    }
    get type() { return "POSITION"; }
    // x: number = 0;
    // y: number = 0;
}
export class Move implements ICommand {
    get type() { return "MOVE"; }
    constructor(
        public position = new Point(0, 0),
        public duration: number = 1,
        public transition: Transitions = "easeInOutExpo") {}
}
export class MoveToTarget extends ToTarget {
    get type() { return "MOVE_TARGET"; }
    constructor() {
        super()
    }
}
export class Curve extends Move {
    get type() { return "CURVE"; }
}
export class CurveToTarget extends ToTarget {
    get type() { return "CURVE_TARGET"; }
}
export class Touch implements ICommand {
    get type() { return "TOUCH"; }
}
export class StartDrag implements ICommand {
    get type() { return "START_DRAG"; }
    target?: Container;
}
export class StopDrag implements ICommand {
    get type() { return "STOP_DRAG"; }
}
export class Wait implements ICommand {
    get type() { return "WAIT"; }
    duration: number = 0.5;
}
export class Callback implements ICommand {
    get type() { return "CALLBACK"; }
    callback?: () => void;
}
export class Hide implements ICommand {
    get type() { return "HIDE"; }
    delay: number = 0;
}


export class TouchAnimation extends ContainerBase {
    public static instance?: TouchAnimation;
    private hand: SimpleBitmap;
    private dragItem?: SimpleBitmap;
    private commandList: ICommand[] = [];
    public completed = new Signal();

    constructor(private lockInput = false) {
        super();
        if (TouchAnimation.instance) {
            TouchAnimation.instance.dispose();
        }
        TouchAnimation.instance = this;

        this.hand = new SimpleBitmap("icon_touch.png");
        this.hand.pivot = new Point(33, 11);
        this.interactive = false;
        this.interactiveChildren = false;
        // this.hand.interactive = false;
        this.visible = false;
        this.addChild(this.hand);
    }

    addCommand(cmd: ICommand) { this.commandList.push(cmd); }
    addSetPositionCommand(targetX = 0, targetY = 0) {
        this.addCommand(new SetPosition(targetX, targetY));
        return this;
    }
    addMoveCommand(duration = 1, targetX = 0, targetY = 0, transition = "easeInOutExpo") {
        this.addCommand(<Move>{type: "MOVE", duration, position: { x: targetX, y:targetY }, transition});
        return this;
    }
    //  addCurveCommand(duration = 1, targetX = 0, targetY = 0, transition = "easeInOutExpo") {
    //     // this.addCommand({type:"CURVE", duration, x: targetX, y:targetY, transition});
    // }
    //  addCurveToTargetCommand(target: Container, duration = 1, offsetX = 0, offsetY = 0, transition = "easeInOutExpo") {
    //     // this.addCommand({type:"CURVE_TARGET", duration: duration, target: target, offsetX:offsetX, offsetY:offsetY, transition:transition});
    // }
    addMoveToTargetCommand(target: Container, duration = 1, offsetX = 0, offsetY = 0, transition = "easeInOutExpo") {
        this.addCommand(<MoveToTarget>{type: "MOVE_TARGET", duration, target: target, offset: { x: offsetX, y: offsetY }, transition});
        return this;
    }
    addTouchCommand() {
        this.addCommand({type:"TOUCH"});
        return this;
    }
    addStartDrag(target: Container) {
        this.addCommand(<StartDrag>{type:"START_DRAG", target: target});
        return this;
    }
    addStopDrag() {
        this.addCommand(<StopDrag>{type:"STOP_DRAG"});
        return this;
    }
    addWaitCommand(durationSeconds = 0.5) {
        this.addCommand(<Wait>{type:"WAIT", duration: durationSeconds * 1000});
        return this;
    }
    addHideCommand(delaySeconds = 0) {
        this.addCommand(<Hide>{type:"HIDE", delay: delaySeconds});
        return this;
    }
    // public addCallbackCommand(callback: () => void) {
    //     // this.addCommand({type:"CALLBACK", callback:callback});
    // }

    start() {
       new DoLater(this, this.startNextCommand, 0);
    }

    stop() {
        this.commandList = [];
        Tweener.removeTweens(this);
    }

    startAsync() {
        let lastComplete = false;
        this.onCommandComplete = () => { lastComplete = true; };

        return new Promise<void>((res, rej) => {
            const startNext = () => {
                if (this.commandList.length == 0) {
                    res();
                } else {
                    lastComplete = false;
                    this.startNextCommand();
                    const h = setInterval(() => {
                        if (lastComplete) {
                            clearInterval(h);
                            startNext();
                        }
                    }, 10);
                }
            };
            startNext();
        });
    }

    private startNextCommand() {
        if (!this.parent) { return; }
        if (!this.commandList) { return; }
        if (this.commandList.length == 0) {
            this.dispose();
            return;
        }

        this.visible = true;
        const cmd = this.commandList[0];
        // console.log("Start next cmd", cmd);
        this.commandList.splice(0, 1);
        switch (cmd.type) {
            case "POSITION":
                const pos = <SetPosition>cmd;
                this.position.x = pos.x;
                this.position.y = pos.y;
                this.onCommandComplete();
                break;

            case "MOVE":
                const mv = <Move>cmd;
                Tweener.addTween(this, { time: mv.duration, x: mv.position.x, y: mv.position.y, transition: mv.transition, onComplete: () => this.onCommandComplete()});
                break;
            
            case "CURVE":
                const cv = <Curve>cmd;
                Tweener.addTween(this, { time: cv.duration, y: cv.position.y, transition: "easeInCirc"});
                Tweener.addTween(this, { time: cv.duration, x: cv.position.x,  transition: "easeOutCirc", onComplete: () => this.onCommandComplete()});
                break;

            case "MOVE_TARGET":
            case "CURVE_TARGET":
                const ctt = <CurveToTarget>cmd;
                if (ctt.target) {
                    if (ctt.target.parent) {
                        const bounds = ctt.target.getLocalBounds(); // TODO: use global to local functionality
                        const pt = this.parent.toLocal(new Point(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5), ctt.target);
                        if (ctt.type == "CURVE_TARGET") {
                            Tweener.addTween(this, {time: ctt.duration, y: pt.y + ctt.offset.y, transition:"easeInCirc"});
                            Tweener.addTween(this, {time: ctt.duration, x: pt.x + ctt.offset.x,  transition:"easeOutCirc", onComplete:()=>this.onCommandComplete()});
                        } else {
                            Tweener.addTween(this, {time: ctt.duration, x: pt.x + ctt.offset.x, y: pt.y + ctt.offset.y, transition:ctt.transition, onComplete:()=>this.onCommandComplete()});
                        }
                    } else {
                        // console.log("nextCommand.target.parent", cmd.target.parent);
                        this.onCommandComplete();
                    }
                }
                break;

            case "TOUCH":
                const tc = <Touch>cmd;
                this.position.y -= 8;
                Tweener.addTween(this.position, { time: 0.2, y: this.position.y + 8, onComplete: () => this.onCommandComplete()});
                this.addChildAt(new CircleEffect(0, 0xFFFFFF), 0);
                break;

            case "START_DRAG":
                const sg = <StartDrag>cmd;
                if (sg.target && sg.target.parent) {
                    const bounds = sg.target.getLocalBounds();
                    // this.dragItem = new SimpleBitmap("icon_touch.png");
                    const texture = SceneGraph.snapShotWithRenderer(null, sg.target, bounds);
                    this.dragItem = new SimpleBitmap(texture);

                    this.dragItem.label = `TouchDrag_${sg.target.label}`;
                    this.dragItem.alpha = 0.5;
                    this.dragItem.scale = sg.target.scale.clone();
                    this.dragItem.pivot.x = -bounds.x;
                    this.dragItem.pivot.y = -bounds.y;
                    const pt = this.toLocal(new Point(), sg.target);
                    this.dragItem.position = pt;
                    this.dragItem.rotation = sg.target.rotation;
                    this.addChildAt(this.dragItem, 0);
                }

                this.position.y -= 8;
                Tweener.addTween(this.position, {time: 0.2, y: this.position.y+ 8 , onComplete: () => this.onCommandComplete()});
                this.addChildAt(new CircleEffect(0, 0xFFFFFF), 0);
                break;

            case "STOP_DRAG":
                if (this.dragItem) {
                    this.removeChild(this.dragItem);
                    this.dragItem.destroyTexture();
                    this.dragItem.dispose();
                    this.dragItem = undefined;
                }
                this.onCommandComplete();
                break;

            case "WAIT":
                const wt = <Wait>cmd;
                new DoLater(this, this.onCommandComplete, wt.duration);
                break;

            case "CALLBACK":
                const cb = <Callback>cmd;
                cb.callback && cb.callback();
                this.onCommandComplete();
                break;

            case "HIDE":
                const ht = <Hide>cmd;
                const f = () => {
                    this.visible = false;
                    this.onCommandComplete();
                };
                if (ht.delay) {
                    new DoLater(this, () => f(), ht.delay);
                } else {
                    f();
                }
                break;


            default:
                break;
        }
    }

    private onCommandComplete() {
        this.startNextCommand();
    }

    dispose() {
        super.dispose();

        if (TouchAnimation.instance == this) {
            TouchAnimation.instance = undefined;
        }

        DoLater.removeAllObjectFunctions(this);

        if (this.completed) {
            this.completed.dispatch(this);
            // this.completed = null;
        }

        this.dragItem = undefined;
        this.commandList = [];
    }
}
