import { Point, Rectangle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { Signal } from "../../lib/Signal";
import { Item, Phase } from "../../logiclib/controllers/gameController";
import { AddItemArgs, GameSignalsPublicWM, WMController } from "../../logiclib/controllers/wmController";
import { WMButton } from "./WMButton";
import { Tweener } from "../../lib/Tweener";
import { DoLater } from "../../lib/DoLater";
import { AssetDef } from "../../lib/AssetLoader";
import { TouchAnimation } from "../../ui/TouchAnimation";

export abstract class WMProblem extends ContainerBase {
    public assetsToLoad: AssetDef[] = [];

    constructor(protected controller: WMController, protected problemRect: Rectangle) {
        super();
        this.controllerHookup(controller.signals as GameSignalsPublicWM);
    }

    protected controllerHookup(signals: GameSignalsPublicWM) {
        signals.hilite.add(arg => { this.hilite(arg.id, arg.on); });
        signals.prePromptUser.add(() => this.prePromptUser());
        signals.promptUser.add(() => this.promptUser());
        signals.enable.add(arg => { this.enabled = arg.value; return; });
        signals.showInstructions.add(async () => {
            return await this.showInstructions();
        });
        signals.phaseChange.add(args => {
            if (args.phase == Phase.preStimulus) {
                this.hilitedIdSequence = [];
            }
        });
    }

    postConstruct() { }

    private demoAnimation?: TouchAnimation;
    protected async showInstructions() {
        if (!this.hilitedIdSequence.length) {
            console.warn("No demo sequence");
            return;
        }
        this.demoAnimation = new TouchAnimation();
        this.addChild(this.demoAnimation);

        for (const id of this.hilitedIdSequence) {
            const button = this.items.get(id)?.button;
            if (!button) {
                console.log("button not found", id);
                break;
            }
            this.demoAnimation.addWaitCommand(0.1)
                .addMoveToTargetCommand(button)
                .addWaitCommand(0.3)
                .addTouchCommand()
                .addWaitCommand(0.3);
        }

        await this.demoAnimation.startAsync();
        this.demoAnimation.dispose();
        this.demoAnimation = undefined;
    }

    protected hilitedIdSequence: string[] = []; // used to remember sequence for instructions
    protected hilite(id: string, on: boolean) {
        const item = this.items.get(id);
        // console.log("hilite", id, on, item?.button);
        if (!item) { console.warn("no item", id); return; }
        
        item.button.stateImage = on ? "down" : "";
        if (on) this.hilitedIdSequence.push(id);
    }

    protected items = new Map<string, { button: WMButton; item?: Item; }>();

    protected getItemPosition(item: Item, time = 0, scale = 1, offset = new Point(0, 0)) {
        // const fact = 35;
        const pos = this.controller.itemLayout().location({ x: item.x , y: item.y }, time);
        return new Point(pos.x * scale + offset.x, pos.y * scale + offset.y);
    }

    protected createItem(item: Item): WMButton {
        const sp = new WMButton(item.id, "circleButton0{}.png");
        sp.position = this.getItemPosition(item, 0, 175);
        return sp;
    }

    async createItemsPublic(arg: AddItemArgs) {
        this.createItems(arg);
        await this.bounceIn();
    }

    protected bounceIn() {
        this.scale = 0.1; // for initial bounce-in effect
        return new Promise<void>((res) => {
            Tweener.addTween(this, { scale: 1, time: 0.5, transition: "easeOutElastic", onComplete: () => res()});
        });
    }

    protected createItems(arg: AddItemArgs, parent?: ContainerBase) {
        const buttons = arg.items.map((o, i) => ({ button: this.createItem(o), item: o }));
        parent = parent || this;

        for (const o of buttons) {
            o.button.clicked.add(() => {
                this.controller.click(o.button.id);
            });
            this.items.set(o.button.label, { button: o.button, item: o.item });
            parent.addChild(o.button);
        }
        // const bounds = this.getBounds();
        // parent.pivot = RectangleUtils.getPoint(this.getBounds()); //new Point(bounds.width / 2, bounds.height / 2);
        // this.position = RectangleUtils.getPoint(this.problemRect);
        this.enabled = false;
    }

    completedProblem = new Signal();

    async prePromptUser() {}
    async promptUser() {
        const ms = 1000;
        for (const [_, item] of this.items) {
            item.button.flash(ms);
        }
        await DoLater.delay(ms);
    }

    set enabled(value: boolean) {
        for (const [_, item] of this.items) {
            // item.button.reset();
            item.button.enabled = value;
        }
    }

    hide() { throw new Error("Method not implemented."); }

    protected isDisposed = false;
}

export class WMGridProblem extends WMProblem {
}

export class WMRotateProblem extends WMGridProblem {
    protected controllerHookup(signals: GameSignalsPublicWM): void {
        signals.phaseChange.add(arg => { if (arg.phase === Phase.preStimulus) this.rotation = 0; });
        super.controllerHookup(signals);
    }
    prePromptUser() {
        // const center = new Point(0, 0);
        // this.getItemPosition(item, 0, 175);
        return new Promise<void>(res => 
            // Tweener.addTween({ value: 0 }, { value: Math.PI / 2, time: .7, transition: "linear",
            //     onUpdate: args => {
            //         this.children.forEach(c => c.position = )
            //          console.log("asd", args)},
            //     onComplete: () => res() })
            Tweener.addTween(this, { rotation: Math.PI / 2, time: .7, transition: "linear", onComplete: () => res() })
        );
    }
}

export class WMCircleProblem extends WMProblem {
    private elapsed = 0;
    update(delta: number) {
        for (const [id, item] of this.items) {
            // if (this.elapsed % 100 == 0 && id == "1") console.log("ass", this.getItemPosition(item.item!, this.elapsed, 2.50))
            if (item.item) item.button.position = this.getItemPosition(item.item, this.elapsed, 350);
        }
        this.elapsed += Math.min(delta, 20);
    }
}
