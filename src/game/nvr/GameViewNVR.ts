import { Graphics, GraphicsContext, Point, Rectangle } from "pixi.js";
import { GameViewWithController } from "../GameViewWithController";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { GameSignalsPublicNVR, NVRController } from "../../logiclib/controllers/nvrController";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { IPhaseDefinition } from "../../logiclib/nswagclient";
import { DragDropManager } from "../../lib/graphics/behaviors/DragDropManager";
import { DropAreaBehavior } from "../../lib/graphics/behaviors/DropAreaBehavior";
import { ThemeButton } from "../../ui/ThemeButton";
import { App } from "../../App";
import { Phase } from "../../logiclib/controllers/gameController";
import { PhaseDataWrapper } from "../PhaseDataWrapper";
import { ThemeManager } from "../../ThemeManager";

class CardSlot extends ContainerBase {
    constructor(size: { x: number, y: number}) {
        super();
        const sp = new Sprite9("inputFrame01.png", new Point(size.x, size.y), new Rectangle(20, 20, 91, 105));
        this.addChild(sp);
    }
}

class Card extends ContainerBase {
    static CardSize: any;
    constructor(svg: string, size: { x: number, y: number}) {
        super();

        const bg = new Sprite9("buttonFrame03.png", new Point(size.x, size.y), new Rectangle(14, 14, 1, 1));
        this.addChild(bg);
        
        const ctx = new GraphicsContext().svg(svg);
        const q = new Graphics(ctx);
        q.scale = 1.5;
        this.addChild(q);
        q.position = {x: 50 / q.scale.x - 8, y: 50 / q.scale.x - 8};
    }
}

export class GameViewNVR extends GameViewWithController {
    private confirmButton: ThemeButton;
    private dndMgr = new DragDropManager(this);

    constructor(phaseData: PhaseDataWrapper) {
        super(phaseData);

        this.confirmButton = new ThemeButton("next");
        this.confirmButton.visible = false;
        this.confirmButton.position = { x: App.instance.rendererManager.stageWidth - 100, y: App.instance.rendererManager.stageHeight - 250 };
        this.confirmButton.clicked.add(() => {
            const response = this.dndMgr.getContents().map(o => ({slotId: parseInt(o.area.id || "-1"), alternativeId: parseInt(o.content[0]?.id || "-1")}));
            // console.log("NVR response", response);
            (this.controller as NVRController).respond(response);
        });
        this.addChild(this.confirmButton);
    }

    protected subInit(): void {
        this.levelIndicator.visible = true;
    }

    protected controllerHookup() {
        this.controllerHookupMain();

        const signals = this.controller.signals as GameSignalsPublicNVR;

        //this.configureInterstimuli(); // nope, not in NVR
        const scaling = 0.6;
        const cardSize = { x: 200, y: 200 };
        const spacing = 50;
        const xyToPosition = (xy:{ x: number, y: number}) => ({ x: xy.x * (cardSize.x + spacing) * scaling, y: xy.y * (cardSize.y + spacing) * scaling});

        const questionContainer = new ContainerBase();
        questionContainer.position = { x: 250, y : 100};
        this.addChild(questionContainer);

        const alternativesContainer = new ContainerBase();
        alternativesContainer.position = { x: 250, y : 400};
        this.addChild(alternativesContainer);

        this.dndMgr.contentUpdated.add(arg => {
            this.confirmButton.visible = arg.manager.isFilled;
        });

        signals.phaseChange.add(arg => {
           if (arg.phase === Phase.fetchStimulus) {
                questionContainer.removeAllChildren();
                alternativesContainer.removeAllChildren();
                this.dndMgr.clearAll();
                this.confirmButton.visible = false;
           }
        });

        signals.responseAnalyzed.add(arg => {
            if (arg.finished) {
                this.controller.start();
            }
        });

        // mgr.filled.add(arg => { });
        signals.setDragTargets.add(args => {
            args.items.forEach(o => {
                // console.log("slot", o.x, o.y);
                const c = new CardSlot(cardSize);
                c.scale = scaling;
                c.position = xyToPosition({ x: o.x, y: o.y});
                questionContainer.addChild(c);

                const dropArea = new DropAreaBehavior(c, 90);
                dropArea.id = o.index.toString();
                this.dndMgr.addDropArea(dropArea);
            });
        });

        signals.addItems.add(args => {
            const invalids = args.items.filter(o => !o.text);
            if (invalids.length) {
                console.warn("Invalid items", invalids);
                args.items = args.items.filter(o => !!o.text);
            }

            args.items.forEach(o => {
                if (!o.text) throw new Error("No text");
                const c = new Card(o.text, cardSize);
                c.scale = scaling;
                // console.log("item", o.type, o.x, o.y);
                c.position = xyToPosition({ x: o.x, y: o.y});
                if (o.type == "Q") {
                    questionContainer.addChild(c);
                } else if (o.type == "A") {
                    alternativesContainer.addChild(c);
                    c.interactive = true;
                    const drag = new DraggableBehavior(c, c);
                    drag.id = (alternativesContainer.children.length - 1).toString();
                    // console.log("DragId", drag.id);
                    this.dndMgr.addDraggable(drag);
                }
            });
            const qBounds = questionContainer.getLocalBounds();
            questionContainer.x = (ThemeManager.theme.stageSize.x - qBounds.width) / 2;
        });
    }

    protected override async startTest() {
        await super.startTest();
        await this.controller.start();
    }
}
